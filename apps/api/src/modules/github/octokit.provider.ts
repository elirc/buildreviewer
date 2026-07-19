import { Octokit } from '@octokit/rest';
import type {
  PublishPayload,
  PullFileDto,
  PullMeta,
  PullSummaryDto,
  RepoInfo,
} from '@reviewdeck/shared';
import { AppError } from '../../common/errors';
import type { CodeHostProvider } from './provider';

function mapGithubError(e: unknown): AppError {
  const err = e as {
    status?: number;
    message?: string;
    response?: { data?: any; headers?: Record<string, string> };
  };
  const status = err.status;
  const headers = err.response?.headers ?? {};
  if (status === 401) {
    return new AppError('GITHUB_UNAUTHORIZED', 'Token was rejected by GitHub', 401);
  }
  if (status === 403 || status === 429) {
    if (headers['x-ratelimit-remaining'] === '0' || status === 429) {
      const reset = headers['x-ratelimit-reset'];
      const resetAt = reset ? new Date(Number(reset) * 1000).toISOString() : undefined;
      return new AppError('GITHUB_RATE_LIMITED', 'GitHub rate limit exceeded', 429, { resetAt });
    }
    return new AppError('GITHUB_FORBIDDEN', 'GitHub denied access — check token scopes', 403);
  }
  if (status === 404) {
    return new AppError('NOT_FOUND', 'Not found on GitHub (or token lacks access)', 404);
  }
  if (status === 422) {
    return new AppError('GITHUB_UNPROCESSABLE', 'GitHub rejected the request', 422, {
      github: err.response?.data,
    });
  }
  return new AppError('INTERNAL', `GitHub request failed: ${err.message ?? 'unknown error'}`, 502);
}

export class OctokitProvider implements CodeHostProvider {
  private readonly octokit: Octokit;

  constructor(token: string, baseUrl: string) {
    this.octokit = new Octokit({ auth: token, baseUrl });
  }

  private async call<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      throw e instanceof AppError ? e : mapGithubError(e);
    }
  }

  async verifyToken(): Promise<{ login: string; name?: string; avatarUrl?: string }> {
    return this.call(async () => {
      const { data } = await this.octokit.users.getAuthenticated();
      return { login: data.login, name: data.name ?? undefined, avatarUrl: data.avatar_url };
    });
  }

  async getRepo(owner: string, name: string): Promise<RepoInfo> {
    return this.call(async () => {
      const { data } = await this.octokit.repos.get({ owner, repo: name });
      return {
        owner: data.owner.login,
        name: data.name,
        defaultBranch: data.default_branch,
        isPrivate: data.private,
      };
    });
  }

  async listOpenPulls(owner: string, name: string): Promise<PullSummaryDto[]> {
    return this.call(async () => {
      const { data } = await this.octokit.pulls.list({
        owner,
        repo: name,
        state: 'open',
        per_page: 100,
        sort: 'updated',
        direction: 'desc',
      });
      return data.map((p) => ({
        number: p.number,
        title: p.title,
        author: p.user?.login ?? 'unknown',
        authorAvatar: p.user?.avatar_url ?? null,
        headRef: p.head.ref,
        baseRef: p.base.ref,
        updatedAt: p.updated_at,
        draft: Boolean(p.draft),
      }));
    });
  }

  async getPull(owner: string, name: string, number: number): Promise<PullMeta> {
    return this.call(async () => {
      const { data } = await this.octokit.pulls.get({ owner, repo: name, pull_number: number });
      return {
        number: data.number,
        title: data.title,
        body: data.body,
        author: data.user?.login ?? 'unknown',
        authorAvatar: data.user?.avatar_url ?? null,
        baseRef: data.base.ref,
        headRef: data.head.ref,
        baseSha: data.base.sha,
        headSha: data.head.sha,
        draft: Boolean(data.draft),
        updatedAt: data.updated_at,
      };
    });
  }

  async listPullFiles(owner: string, name: string, number: number): Promise<PullFileDto[]> {
    return this.call(async () => {
      const files = (await this.octokit.paginate('GET /repos/{owner}/{repo}/pulls/{pull_number}/files', {
        owner,
        repo: name,
        pull_number: number,
        per_page: 100,
      })) as Array<{
        filename: string;
        status: string;
        additions: number;
        deletions: number;
        patch?: string;
        previous_filename?: string;
      }>;
      return files.map((f) => ({
        path: f.filename,
        status: f.status,
        additions: f.additions,
        deletions: f.deletions,
        patch: f.patch,
        previousPath: f.previous_filename,
      }));
    });
  }

  async createReview(
    owner: string,
    name: string,
    number: number,
    review: PublishPayload,
  ): Promise<{ reviewId: string; commentIds: Record<string, string> }> {
    return this.call(async () => {
      const { data } = await this.octokit.pulls.createReview({
        owner,
        repo: name,
        pull_number: number,
        commit_id: review.commitId,
        body: review.body,
        event: review.event,
        comments: review.comments.map((c) => ({
          path: c.path,
          body: c.body,
          line: c.line,
          side: c.side,
          ...(c.start_line != null ? { start_line: c.start_line, start_side: c.start_side } : {}),
        })),
      });
      const commentIds: Record<string, string> = {};
      try {
        const posted = (await this.octokit.paginate(
          'GET /repos/{owner}/{repo}/pulls/{pull_number}/reviews/{review_id}/comments',
          { owner, repo: name, pull_number: number, review_id: data.id, per_page: 100 },
        )) as Array<{ id: number; path: string; line?: number | null }>;
        for (const local of review.comments) {
          const match = posted.find((p) => p.path === local.path && p.line === local.line);
          if (match) commentIds[local.localId] = String(match.id);
        }
      } catch {
        // Best-effort only — the review itself succeeded.
      }
      return { reviewId: String(data.id), commentIds };
    });
  }
}
