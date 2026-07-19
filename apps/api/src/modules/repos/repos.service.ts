import { Injectable } from '@nestjs/common';
import type { RepositoryDto } from '@reviewdeck/shared';
import { AppError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { GithubService } from '../github/github.service';

/** Accepts "owner/name" pairs or a pasted GitHub URL. */
export function parseRepoRef(input: { owner?: string; name?: string; url?: string }): {
  owner: string;
  name: string;
} {
  if (input.owner && input.name) return { owner: input.owner, name: input.name };
  const source = input.url ?? input.owner ?? input.name ?? '';
  const m = /(?:github\.com[/:])?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/.exec(source.trim());
  if (!m) throw AppError.validation('Provide { owner, name } or a GitHub repository URL');
  return { owner: m[1], name: m[2] };
}

@Injectable()
export class ReposService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
  ) {}

  private toDto(repo: {
    id: string;
    owner: string;
    name: string;
    defaultBranch: string;
    isPrivate: boolean;
    addedAt: Date;
    _count?: { sessions: number };
  }): RepositoryDto {
    return {
      id: repo.id,
      owner: repo.owner,
      name: repo.name,
      defaultBranch: repo.defaultBranch,
      isPrivate: repo.isPrivate,
      addedAt: repo.addedAt.toISOString(),
      openSessionCount: repo._count?.sessions ?? 0,
    };
  }

  async list(): Promise<RepositoryDto[]> {
    const repos = await this.prisma.repository.findMany({
      orderBy: { addedAt: 'desc' },
      include: { _count: { select: { sessions: { where: { status: 'DRAFT' } } } } },
    });
    return repos.map((r) => this.toDto(r));
  }

  async track(input: { owner?: string; name?: string; url?: string }): Promise<RepositoryDto> {
    const conn = await this.prisma.connection.findFirst();
    if (!conn) throw AppError.noConnection();
    const ref = parseRepoRef(input);
    const info = await this.github.getRepo(ref.owner, ref.name); // validates existence/access
    const repo = await this.prisma.repository.upsert({
      where: {
        connectionId_owner_name: { connectionId: conn.id, owner: info.owner, name: info.name },
      },
      create: {
        connectionId: conn.id,
        owner: info.owner,
        name: info.name,
        defaultBranch: info.defaultBranch,
        isPrivate: info.isPrivate,
      },
      update: { defaultBranch: info.defaultBranch, isPrivate: info.isPrivate },
      include: { _count: { select: { sessions: { where: { status: 'DRAFT' } } } } },
    });
    return this.toDto(repo);
  }

  async untrack(id: string): Promise<{ ok: true }> {
    const repo = await this.prisma.repository.findUnique({ where: { id } });
    if (!repo) throw AppError.notFound('Repository is not tracked');
    await this.prisma.repository.delete({ where: { id } });
    return { ok: true };
  }

  async byIdOrThrow(id: string): Promise<{ id: string; owner: string; name: string }> {
    const repo = await this.prisma.repository.findUnique({ where: { id } });
    if (!repo) throw AppError.notFound('Repository is not tracked');
    return repo;
  }
}
