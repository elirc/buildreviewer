import { Injectable } from '@nestjs/common';
import { parsePatch, validateAnchor, type DraftCommentDto, type Side } from '@reviewdeck/shared';
import { AppError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { GithubService } from '../github/github.service';
import { toCommentDto } from '../sessions/sessions.service';

export interface CreateCommentInput {
  filePath: string;
  side: Side;
  line: number;
  startLine?: number | null;
  body: string;
  severity: string;
}

export interface PatchCommentInput {
  body?: string;
  severity?: string;
  filePath?: string;
  side?: Side;
  line?: number;
  startLine?: number | null;
}

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
  ) {}

  private async assertAnchorInDiff(
    session: { repository: { owner: string; name: string }; prNumber: number; headSha: string },
    filePath: string,
    side: Side,
    line: number,
    startLine?: number | null,
  ): Promise<void> {
    const files = await this.github.listPullFiles(
      session.repository.owner,
      session.repository.name,
      session.prNumber,
      session.headSha,
    );
    const file = files.find((f) => f.path === filePath);
    if (!file) throw AppError.validation(`File ${filePath} is not part of this PR's diff`);
    if (!file.patch) {
      throw AppError.validation(`No diff is available for ${filePath} (binary or too large) — commenting is disabled`);
    }
    if (!validateAnchor(parsePatch(file.patch), side, line, startLine)) {
      throw AppError.validation(
        `Line ${startLine != null ? `${startLine}–${line}` : line} (${side}) is not part of the diff for ${filePath}`,
      );
    }
  }

  async create(sessionId: string, input: CreateCommentInput): Promise<DraftCommentDto> {
    const session = await this.prisma.reviewSession.findUnique({
      where: { id: sessionId },
      include: { repository: true },
    });
    if (!session) throw AppError.notFound('Session not found');
    if (session.status !== 'DRAFT') throw AppError.sessionNotDraft(session.status);

    await this.assertAnchorInDiff(session, input.filePath, input.side, input.line, input.startLine);

    const created = await this.prisma.draftComment.create({
      data: {
        sessionId,
        filePath: input.filePath,
        side: input.side,
        line: input.line,
        startLine: input.startLine ?? null,
        body: input.body,
        severity: input.severity,
      },
    });
    return toCommentDto(created);
  }

  async patch(id: string, input: PatchCommentInput): Promise<DraftCommentDto> {
    const comment = await this.prisma.draftComment.findUnique({
      where: { id },
      include: { session: { include: { repository: true } } },
    });
    if (!comment) throw AppError.notFound('Comment not found');
    if (comment.session.status !== 'DRAFT') throw AppError.sessionNotDraft(comment.session.status);

    const reAnchoring =
      input.filePath !== undefined ||
      input.side !== undefined ||
      input.line !== undefined ||
      input.startLine !== undefined;

    let statusUpdate: { status?: string; failReason?: null } = {};
    if (reAnchoring) {
      const filePath = input.filePath ?? comment.filePath;
      const side = input.side ?? (comment.side as Side);
      const line = input.line ?? comment.line;
      const startLine = input.startLine === undefined ? comment.startLine : input.startLine;
      await this.assertAnchorInDiff(comment.session, filePath, side, line, startLine);
      // A validated anchor revives orphaned/failed drafts.
      if (comment.status === 'ORPHANED' || comment.status === 'FAILED') {
        statusUpdate = { status: 'DRAFT', failReason: null };
      }
    }

    const updated = await this.prisma.draftComment.update({
      where: { id },
      data: {
        body: input.body,
        severity: input.severity,
        filePath: input.filePath,
        side: input.side,
        line: input.line,
        startLine: input.startLine === undefined ? undefined : input.startLine,
        ...statusUpdate,
      },
    });
    return toCommentDto(updated);
  }

  async remove(id: string): Promise<{ ok: true }> {
    const comment = await this.prisma.draftComment.findUnique({
      where: { id },
      include: { session: true },
    });
    if (!comment) throw AppError.notFound('Comment not found');
    if (comment.session.status !== 'DRAFT') throw AppError.sessionNotDraft(comment.session.status);
    await this.prisma.draftComment.delete({ where: { id } });
    return { ok: true };
  }
}
