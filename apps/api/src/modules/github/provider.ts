import type {
  PublishPayload,
  PullFileDto,
  PullMeta,
  PullSummaryDto,
  RepoInfo,
} from '@reviewdeck/shared';

/**
 * Provider-agnostic code host interface (§7). Only the Octokit implementation
 * exists in v1; nothing outside the github module may import Octokit.
 */
export interface CodeHostProvider {
  verifyToken(): Promise<{ login: string; name?: string; avatarUrl?: string }>;
  getRepo(owner: string, name: string): Promise<RepoInfo>;
  listOpenPulls(owner: string, name: string): Promise<PullSummaryDto[]>;
  getPull(owner: string, name: string, number: number): Promise<PullMeta>;
  listPullFiles(owner: string, name: string, number: number): Promise<PullFileDto[]>;
  createReview(
    owner: string,
    name: string,
    number: number,
    review: PublishPayload,
  ): Promise<{ reviewId: string; commentIds: Record<string, string> }>;
}

/** Factory signature so tests can substitute a fake provider. */
export type ProviderFactory = (token: string, baseUrl: string) => CodeHostProvider;

export const PROVIDER_FACTORY = Symbol('PROVIDER_FACTORY');
