import { Inject, Injectable } from '@nestjs/common';
import type { PublishPayload, PullFileDto, PullMeta, PullSummaryDto, RepoInfo } from '@reviewdeck/shared';
import { loadConfig } from '../../config';
import { decryptToken, deriveKey, maskToken } from '../../common/crypto';
import { AppError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { PROVIDER_FACTORY, type CodeHostProvider, type ProviderFactory } from './provider';

const LIST_TTL_MS = 60_000;
const FILES_TTL_MS = 300_000;

interface CacheEntry {
  expires: number;
  value: unknown;
}

/**
 * The only place where the stored token is decrypted and the only gateway to
 * the code host. Wraps the provider with short-lived in-memory caches (§4).
 */
@Injectable()
export class GithubService {
  private cache = new Map<string, CacheEntry>();
  private boundProvider: { key: string; provider: CodeHostProvider } | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(PROVIDER_FACTORY) private readonly providerFactory: ProviderFactory,
  ) {}

  // ── token / connection ────────────────────────────────────────────────

  async verifyToken(token: string): Promise<{ login: string; name?: string; avatarUrl?: string }> {
    const provider = this.providerFactory(token, loadConfig().GITHUB_API_BASE);
    return provider.verifyToken();
  }

  /** Masked display hint for the stored token; decryption stays inside this service. */
  async tokenHint(): Promise<string | undefined> {
    const conn = await this.prisma.connection.findFirst();
    if (!conn) return undefined;
    try {
      return maskToken(this.decrypt(conn.encryptedToken));
    } catch {
      return undefined;
    }
  }

  private decrypt(encryptedToken: string): string {
    return decryptToken(encryptedToken, deriveKey(loadConfig().APP_SECRET));
  }

  private async provider(): Promise<CodeHostProvider> {
    const conn = await this.prisma.connection.findFirst();
    if (!conn) throw AppError.noConnection();
    const key = `${conn.id}:${conn.updatedAt.toISOString()}`;
    if (this.boundProvider?.key !== key) {
      this.boundProvider = {
        key,
        provider: this.providerFactory(this.decrypt(conn.encryptedToken), loadConfig().GITHUB_API_BASE),
      };
    }
    return this.boundProvider.provider;
  }

  clearCaches(): void {
    this.cache.clear();
    this.boundProvider = null;
  }

  // ── cached reads ──────────────────────────────────────────────────────

  private async cached<T>(key: string, ttlMs: number, fetcher: () => Promise<T>, bypass = false): Promise<T> {
    const hit = this.cache.get(key);
    if (!bypass && hit && hit.expires > Date.now()) return hit.value as T;
    const value = await fetcher();
    this.cache.set(key, { expires: Date.now() + ttlMs, value });
    return value;
  }

  async getRepo(owner: string, name: string): Promise<RepoInfo> {
    const p = await this.provider();
    return p.getRepo(owner, name);
  }

  async listOpenPulls(owner: string, name: string, bypass = false): Promise<PullSummaryDto[]> {
    const p = await this.provider();
    return this.cached(`pulls:${owner}/${name}`, LIST_TTL_MS, () => p.listOpenPulls(owner, name), bypass);
  }

  async getPull(owner: string, name: string, number: number, fresh = false): Promise<PullMeta> {
    const p = await this.provider();
    return this.cached(`pull:${owner}/${name}#${number}`, LIST_TTL_MS, () => p.getPull(owner, name, number), fresh);
  }

  /** File diffs cached per head sha, per spec (`owner/repo#pr@headSha`). */
  async listPullFiles(owner: string, name: string, number: number, headSha: string): Promise<PullFileDto[]> {
    const p = await this.provider();
    return this.cached(`files:${owner}/${name}#${number}@${headSha}`, FILES_TTL_MS, () =>
      p.listPullFiles(owner, name, number),
    );
  }

  async createReview(
    owner: string,
    name: string,
    number: number,
    review: PublishPayload,
  ): Promise<{ reviewId: string; commentIds: Record<string, string> }> {
    const p = await this.provider();
    const result = await p.createReview(owner, name, number, review);
    this.cache.delete(`pull:${owner}/${name}#${number}`);
    this.cache.delete(`pulls:${owner}/${name}`);
    return result;
  }
}
