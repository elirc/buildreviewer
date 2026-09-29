import { Injectable } from '@nestjs/common';
import {
  appendTally,
  prefixBody,
  type PublishPayload,
  type PublishReviewComment,
  type SessionDto,
  type Severity,
  type Side,
  type Verdict,
} from '@reviewdeck/shared';
import { AppError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { GithubService } from '../github/github.service';
import { toSessionDto } from '../sessions/sessions.service';

const SESSION_INCLUDE = {
  repository: { select: { owner: true, name: true } },
  _count: { select: { comments: true } },
} as const;

@Injectable()
export class PublishService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
  ) {}

  /** Endpoint #18 — the whole publish flow (§8). */
  async publish(sessionId: string, confirmHeadSha: string): Promise<SessionDto> {
    let session = await this.prisma.reviewSession.findUnique({
      where: { id: sessionId },
      include: { repository: true, comments: true },
    });
    if (!session) throw AppError.notFound('Session not found');
    if (session.status !== 'DRAFT') throw AppError.sessionNotDraft(session.status);

    const claim = await this.prisma.reviewSession.updateMany({
      where: { id: sessionId, status: 'DRAFT' },
      data: { status: 'PUBLISHING' },
    });
    if (claim.count === 0) {
      const current = await this.prisma.reviewSession.findUnique({
        where: { id: sessionId },
        select: { status: true },
      });
      throw AppError.sessionNotDraft(current?.status ?? 'missing');
    }

    const rollback = async (): Promise<void> => {
      await this.prisma.reviewSession.updateMany({
        where: { id: sessionId, status: 'PUBLISHING' },
        data: { status: 'DRAFT' },
      });
    };
    let reviewAttempted = false;
    let publishable = session.comments.filter(() => false);

    try {
      session = await this.prisma.reviewSession.findUniqueOrThrow({
        where: { id: sessionId },
        include: { repository: true, comments: true },
      });
      const { owner, name } = session.repository;
      publishable = session.comments.filter((c) => c.status === 'DRAFT' || c.status === 'FAILED');

      if (publishable.length === 0 && session.summaryBody.trim() === '') {
        throw AppError.validation('Nothing to publish: no publishable drafts and the summary is empty');
      }
      // Live head check — never publish against a moved PR.
      const pr = await this.github.getPull(owner, name, session.prNumber, true);
      if (pr.headSha !== session.headSha || confirmHeadSha !== pr.headSha) {
        throw new AppError('HEAD_SHA_DRIFT', 'The PR has new commits — sync the session before publishing', 409, {
          sessionHeadSha: session.headSha,
          currentHeadSha: pr.headSha,
        });
      }

      // GitHub rejects APPROVE / REQUEST_CHANGES on your own PR (§7).
      const conn = await this.prisma.connection.findFirst();
      if (conn && conn.githubLogin === session.prAuthor && session.verdict !== 'COMMENT') {
        throw AppError.validation(
          'GitHub does not allow approving or requesting changes on your own PR — switch the verdict to Comment',
        );
      }

      const payload: PublishPayload = {
        commitId: session.headSha,
        event: session.verdict as Verdict,
        body: appendTally(
          session.summaryBody,
          publishable.map((c) => c.severity as Severity),
        ),
        comments: publishable.map(
          (c): PublishReviewComment => ({
            localId: c.id,
            path: c.filePath,
            body: prefixBody(c.severity as Severity, c.body),
            line: c.line,
            side: c.side as Side,
            ...(c.startLine != null ? { start_line: c.startLine, start_side: c.side as Side } : {}),
          }),
        ),
      };

      reviewAttempted = true;
      const result = await this.github.createReview(owner, name, session.prNumber, payload);

      await this.prisma.$transaction(async (tx) => {
        await tx.reviewSession.update({
          where: { id: sessionId },
          data: { status: 'PUBLISHED', publishedAt: new Date(), githubReviewId: result.reviewId },
        });
        for (const c of publishable) {
          await tx.draftComment.update({
            where: { id: c.id },
            data: {
              status: 'PUBLISHED',
              failReason: null,
              githubCommentId: result.commentIds[c.id] ?? null,
            },
          });
        }
      });

      const fresh = await this.prisma.reviewSession.findUniqueOrThrow({
        where: { id: sessionId },
        include: SESSION_INCLUDE,
      });
      return toSessionDto(fresh);
    } catch (e) {
      if (e instanceof AppError && e.code === 'GITHUB_UNPROCESSABLE') {
        let failedIds: string[] = [];
        try {
          failedIds = await this.markFailedCommentsAndRelease(sessionId, publishable, e);
        } catch {
          // Preserve the provider rejection. The transaction leaves PUBLISHING
          // in place when annotation or release cannot finish safely.
        }
        throw new AppError('GITHUB_UNPROCESSABLE', 'GitHub rejected the review — no review was created', 422, {
          ...e.details,
          failedCommentIds: failedIds,
        });
      }
      const definiteRejection =
        e instanceof AppError &&
        ['GITHUB_UNAUTHORIZED', 'GITHUB_FORBIDDEN', 'GITHUB_RATE_LIMITED'].includes(e.code);
      if (!reviewAttempted || definiteRejection) {
        try {
          await rollback();
        } catch {
          // Preserve the original error and leave PUBLISHING as the retry gate.
        }
        throw e;
      }
      throw new AppError(
        'PUBLISH_AMBIGUOUS',
        'GitHub may have created this review. Reconcile the pull request before retrying.',
        409,
        { sessionId },
      );
    }
  }

  /**
   * GitHub's 422 is atomic — no review was created. Best-effort: match error
   * messages to drafts by file path; if nothing matches, flag every attempted
   * comment so the user can see what was in the failed batch.
   */
  private async markFailedCommentsAndRelease(
    sessionId: string,
    attempted: { id: string; filePath: string }[],
    error: AppError,
  ): Promise<string[]> {
    const github = (error.details as { github?: unknown } | undefined)?.github;
    const raw = JSON.stringify(github ?? error.message);
    let matched = attempted.filter((c) => raw.includes(c.filePath));
    if (matched.length === 0) matched = attempted;
    const reason = summarizeGithub422(github) ?? 'GitHub rejected this comment anchor';
    await this.prisma.$transaction(async (tx) => {
      for (const c of matched) {
        await tx.draftComment.update({
          where: { id: c.id },
          data: { status: 'FAILED', failReason: reason },
        });
      }
      const release = await tx.reviewSession.updateMany({
        where: { id: sessionId, status: 'PUBLISHING' },
        data: { status: 'DRAFT' },
      });
      if (release.count !== 1) throw new Error('Publish claim was lost during 422 recovery');
    });
    return matched.map((c) => c.id);
  }
}

function summarizeGithub422(github: unknown): string | undefined {
  if (!github || typeof github !== 'object') return undefined;
  const g = github as { message?: string; errors?: unknown[] };
  const parts: string[] = [];
  if (g.message) parts.push(g.message);
  for (const err of g.errors ?? []) {
    if (typeof err === 'string') parts.push(err);
    else if (err && typeof err === 'object') {
      const e = err as { message?: string };
      if (e.message) parts.push(e.message);
    }
  }
  return parts.length ? parts.join(' — ') : undefined;
}
