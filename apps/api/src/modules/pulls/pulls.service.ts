import { Injectable } from '@nestjs/common';
import type { PullDetailDto, PullSummaryDto } from '@reviewdeck/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { GithubService } from '../github/github.service';
import { ReposService } from '../repos/repos.service';

/** Beyond this many changed files the PR is served without patches (§7). */
export const FILE_CAP = 300;

@Injectable()
export class PullsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
    private readonly repos: ReposService,
  ) {}

  async listOpen(repositoryId: string): Promise<PullSummaryDto[]> {
    const repo = await this.repos.byIdOrThrow(repositoryId);
    const pulls = await this.github.listOpenPulls(repo.owner, repo.name);
    const draftSessions = await this.prisma.reviewSession.findMany({
      where: { repositoryId, status: 'DRAFT' },
      select: { id: true, prNumber: true },
      orderBy: { createdAt: 'desc' },
    });
    const byPr = new Map<number, string>();
    for (const s of draftSessions) if (!byPr.has(s.prNumber)) byPr.set(s.prNumber, s.id);
    return pulls.map((p) => ({ ...p, existingSessionId: byPr.get(p.number) }));
  }

  async detail(repositoryId: string, prNumber: number): Promise<PullDetailDto> {
    const repo = await this.repos.byIdOrThrow(repositoryId);
    const meta = await this.github.getPull(repo.owner, repo.name, prNumber);
    const files = await this.github.listPullFiles(repo.owner, repo.name, prNumber, meta.headSha);
    const truncated = files.length > FILE_CAP;
    return {
      ...meta,
      totalFiles: files.length,
      truncated,
      // "PR too large": keep the filename list but drop the patches.
      files: truncated ? files.map((f) => ({ ...f, patch: undefined })) : files,
    };
  }
}
