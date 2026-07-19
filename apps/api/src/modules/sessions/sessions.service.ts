import { Injectable } from '@nestjs/common';
import {
  parsePatch,
  validateAnchor,
  type DraftCommentDto,
  type SessionDetailDto,
  type SessionDto,
  type Side,
  type SyncResultDto,
} from '@reviewdeck/shared';
import { AppError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { GithubService } from '../github/github.service';

type SessionRecord = {
  id: string;
  repositoryId: string;
  prNumber: number;
  prTitle: string;
  prAuthor: string;
  baseRef: string;
  headRef: string;
  baseSha: string;
  headSha: string;
  status: string;
  summaryBody: string;
  verdict: string;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  githubReviewId: string | null;
  repository: { owner: string; name: string };
  _count?: { comments: number };
};

export function toCommentDto(c: {
  id: string;
  sessionId: string;
  filePath: string;
  side: string;
  startLine: number | null;
  line: number;
  body: string;
  severity: string;
  status: string;
  failReason: string | null;
  githubCommentId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): DraftCommentDto {
  return {
    id: c.id,
    sessionId: c.sessionId,
    filePath: c.filePath,
    side: c.side as DraftCommentDto['side'],
    startLine: c.startLine,
    line: c.line,
    body: c.body,
    severity: c.severity as DraftCommentDto['severity'],
    status: c.status as DraftCommentDto['status'],
    failReason: c.failReason,
    githubCommentId: c.githubCommentId,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export function toSessionDto(s: SessionRecord): SessionDto {
  return {
    id: s.id,
    repositoryId: s.repositoryId,
    repoOwner: s.repository.owner,
    repoName: s.repository.name,
    prNumber: s.prNumber,
    prTitle: s.prTitle,
    prAuthor: s.prAuthor,
    baseRef: s.baseRef,
    headRef: s.headRef,
    baseSha: s.baseSha,
    headSha: s.headSha,
    status: s.status as SessionDto['status'],
    summaryBody: s.summaryBody,
    verdict: s.verdict as SessionDto['verdict'],
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    publishedAt: s.publishedAt ? s.publishedAt.toISOString() : null,
    githubReviewId: s.githubReviewId,
    commentCount: s._count?.comments ?? 0,
  };
}

const INCLUDE = {
  repository: { select: { owner: true, name: true } },
  _count: { select: { comments: true } },
} as const;

@Injectable()
export class SessionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
  ) {}

  /** Idempotent create: an existing DRAFT session for the PR is returned as-is. */
  async create(repositoryId: string, prNumber: number): Promise<{ session: SessionDto; existing: boolean }> {
    const repo = await this.prisma.repository.findUnique({ where: { id: repositoryId } });
    if (!repo) throw AppError.notFound('Repository is not tracked');

    const existing = await this.prisma.reviewSession.findFirst({
      where: { repositoryId, prNumber, status: 'DRAFT' },
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return { session: toSessionDto(existing), existing: true };

    const pr = await this.github.getPull(repo.owner, repo.name, prNumber, true);
    const created = await this.prisma.reviewSession.create({
      data: {
        repositoryId,
        prNumber,
        prTitle: pr.title,
        prAuthor: pr.author,
        baseRef: pr.baseRef,
        headRef: pr.headRef,
        baseSha: pr.baseSha,
        headSha: pr.headSha,
      },
      include: INCLUDE,
    });
    return { session: toSessionDto(created), existing: false };
  }

  async list(status?: string): Promise<SessionDto[]> {
    const sessions = await this.prisma.reviewSession.findMany({
      where: status ? { status } : undefined,
      include: INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return sessions.map(toSessionDto);
  }

  async detail(id: string): Promise<SessionDetailDto> {
    const s = await this.prisma.reviewSession.findUnique({
      where: { id },
      include: { ...INCLUDE, comments: { orderBy: [{ filePath: 'asc' }, { line: 'asc' }] } },
    });
    if (!s) throw AppError.notFound('Session not found');
    return { ...toSessionDto(s), comments: s.comments.map(toCommentDto) };
  }

  async patch(
    id: string,
    changes: { summaryBody?: string; verdict?: string; status?: string },
  ): Promise<SessionDto> {
    const s = await this.prisma.reviewSession.findUnique({ where: { id }, include: INCLUDE });
    if (!s) throw AppError.notFound('Session not found');

    if (changes.status !== undefined && changes.status !== 'ARCHIVED') {
      throw AppError.validation('Only status ARCHIVED can be set directly');
    }
    const onlyArchiving =
      changes.status === 'ARCHIVED' && changes.summaryBody === undefined && changes.verdict === undefined;
    if (s.status !== 'DRAFT' && !onlyArchiving) {
      throw AppError.sessionNotDraft(s.status);
    }

    const updated = await this.prisma.reviewSession.update({
      where: { id },
      data: {
        summaryBody: changes.summaryBody,
        verdict: changes.verdict,
        status: changes.status,
      },
      include: INCLUDE,
    });
    return toSessionDto(updated);
  }

  /**
   * Re-fetch the PR; on head movement, refresh the snapshot and re-validate
   * every draft anchor against the new diff. Lost anchors → ORPHANED; anchors
   * that exist again → back to DRAFT (§8 #14, §10.5).
   */
  async sync(id: string): Promise<SyncResultDto> {
    const s = await this.prisma.reviewSession.findUnique({
      where: { id },
      include: { repository: true, comments: true },
    });
    if (!s) throw AppError.notFound('Session not found');
    if (s.status !== 'DRAFT') throw AppError.sessionNotDraft(s.status);

    const pr = await this.github.getPull(s.repository.owner, s.repository.name, s.prNumber, true);
    if (pr.headSha === s.headSha) {
      return { headShaChanged: false, orphanedCommentIds: [] };
    }

    const files = await this.github.listPullFiles(
      s.repository.owner,
      s.repository.name,
      s.prNumber,
      pr.headSha,
    );
    const parsedByPath = new Map<string, ReturnType<typeof parsePatch> | null>();
    for (const f of files) parsedByPath.set(f.path, f.patch ? parsePatch(f.patch) : null);

    const orphanedIds: string[] = [];
    await this.prisma.$transaction(async (tx) => {
      await tx.reviewSession.update({
        where: { id },
        data: {
          prTitle: pr.title,
          baseRef: pr.baseRef,
          headRef: pr.headRef,
          baseSha: pr.baseSha,
          headSha: pr.headSha,
        },
      });
      for (const c of s.comments) {
        if (!['DRAFT', 'FAILED', 'ORPHANED'].includes(c.status)) continue;
        const parsed = parsedByPath.get(c.filePath);
        const alive = parsed ? validateAnchor(parsed, c.side as Side, c.line, c.startLine) : false;
        if (!alive) {
          orphanedIds.push(c.id);
          if (c.status !== 'ORPHANED') {
            await tx.draftComment.update({ where: { id: c.id }, data: { status: 'ORPHANED' } });
          }
        } else if (c.status === 'ORPHANED') {
          await tx.draftComment.update({ where: { id: c.id }, data: { status: 'DRAFT' } });
        }
      }
    });

    return { headShaChanged: true, orphanedCommentIds: orphanedIds };
  }
}
