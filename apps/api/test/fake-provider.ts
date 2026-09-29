import type {
  PublishPayload,
  PullFileDto,
  PullMeta,
  PullSummaryDto,
  RepoInfo,
} from '@reviewdeck/shared';
import { AppError } from '../src/common/errors';
import type { CodeHostProvider } from '../src/modules/github/provider';

export interface FakeState {
  validTokens: Record<string, { login: string; name?: string; avatarUrl?: string }>;
  repos: Record<string, RepoInfo>; // key: owner/name
  pulls: Record<string, PullSummaryDto[]>; // key: owner/name
  pullMeta: Record<string, PullMeta>; // key: owner/name#number
  pullFiles: Record<string, PullFileDto[]>; // key: owner/name#number
  /** When set, createReview throws this error instead of succeeding. */
  createReviewError?: Error;
  createReviewGate?: Promise<void>;
  onCreateReview?: () => void;
  createdReviews: { owner: string; name: string; number: number; payload: PublishPayload }[];
  nextReviewId: number;
}

export function baseState(): FakeState {
  return {
    validTokens: {
      'ghp_goodtoken1234567890': { login: 'reviewer', name: 'Rev Iewer', avatarUrl: 'https://a/x.png' },
    },
    repos: {
      'octo/demo': { owner: 'octo', name: 'demo', defaultBranch: 'main', isPrivate: false },
    },
    pulls: {
      'octo/demo': [
        {
          number: 1,
          title: 'Add feature',
          author: 'author-user',
          authorAvatar: null,
          headRef: 'feature',
          baseRef: 'main',
          updatedAt: new Date().toISOString(),
          draft: false,
        },
      ],
    },
    pullMeta: {
      'octo/demo#1': {
        number: 1,
        title: 'Add feature',
        body: 'PR body',
        author: 'author-user',
        authorAvatar: null,
        baseRef: 'main',
        headRef: 'feature',
        baseSha: 'base-sha-1',
        headSha: 'head-sha-1',
        draft: false,
        updatedAt: new Date().toISOString(),
      },
    },
    pullFiles: {
      'octo/demo#1': [
        {
          path: 'src/a.ts',
          status: 'modified',
          additions: 2,
          deletions: 1,
          patch: `@@ -1,4 +1,5 @@
 const a = 1;
-const b = 2;
+const b = 20;
+const c = 3;
 export default a;
 // end`,
        },
      ],
    },
    createdReviews: [],
    nextReviewId: 900,
  };
}

export class FakeProvider implements CodeHostProvider {
  constructor(
    private readonly token: string,
    private readonly state: FakeState,
  ) {}

  private auth(): void {
    if (!this.state.validTokens[this.token]) {
      throw new AppError('GITHUB_UNAUTHORIZED', 'Token was rejected by GitHub', 401);
    }
  }

  async verifyToken(): Promise<{ login: string; name?: string; avatarUrl?: string }> {
    this.auth();
    return this.state.validTokens[this.token];
  }

  async getRepo(owner: string, name: string): Promise<RepoInfo> {
    this.auth();
    const repo = this.state.repos[`${owner}/${name}`];
    if (!repo) throw new AppError('NOT_FOUND', 'Not found on GitHub (or token lacks access)', 404);
    return repo;
  }

  async listOpenPulls(owner: string, name: string): Promise<PullSummaryDto[]> {
    this.auth();
    return this.state.pulls[`${owner}/${name}`] ?? [];
  }

  async getPull(owner: string, name: string, number: number): Promise<PullMeta> {
    this.auth();
    const meta = this.state.pullMeta[`${owner}/${name}#${number}`];
    if (!meta) throw new AppError('NOT_FOUND', 'Not found on GitHub (or token lacks access)', 404);
    return meta;
  }

  async listPullFiles(owner: string, name: string, number: number): Promise<PullFileDto[]> {
    this.auth();
    return this.state.pullFiles[`${owner}/${name}#${number}`] ?? [];
  }

  async createReview(
    owner: string,
    name: string,
    number: number,
    review: PublishPayload,
  ): Promise<{ reviewId: string; commentIds: Record<string, string> }> {
    this.auth();
    this.state.onCreateReview?.();
    if (this.state.createReviewGate) await this.state.createReviewGate;
    if (this.state.createReviewError) throw this.state.createReviewError;
    this.state.createdReviews.push({ owner, name, number, payload: review });
    const reviewId = String(this.state.nextReviewId++);
    const commentIds: Record<string, string> = {};
    review.comments.forEach((c, i) => {
      commentIds[c.localId] = `gh-comment-${reviewId}-${i}`;
    });
    return { reviewId, commentIds };
  }
}
