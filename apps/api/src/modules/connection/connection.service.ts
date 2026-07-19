import { Injectable } from '@nestjs/common';
import type { ConnectionDto } from '@reviewdeck/shared';
import { loadConfig } from '../../config';
import { deriveKey, encryptToken } from '../../common/crypto';
import { AppError } from '../../common/errors';
import { PrismaService } from '../../prisma/prisma.service';
import { GithubService } from '../github/github.service';

@Injectable()
export class ConnectionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly github: GithubService,
  ) {}

  async get(): Promise<ConnectionDto> {
    const conn = await this.prisma.connection.findFirst();
    if (!conn) return { connected: false, host: 'github.com' };
    return {
      connected: true,
      host: conn.host,
      login: conn.githubLogin,
      name: conn.githubName,
      avatarUrl: conn.avatarUrl,
      tokenHint: await this.github.tokenHint(),
      tokenScopeNote: conn.tokenScopeNote,
    };
  }

  async set(token: string): Promise<ConnectionDto> {
    const identity = await this.github.verifyToken(token); // throws GITHUB_UNAUTHORIZED on bad token
    const encryptedToken = encryptToken(token, deriveKey(loadConfig().APP_SECRET));
    const existing = await this.prisma.connection.findFirst();
    if (existing) {
      await this.prisma.connection.update({
        where: { id: existing.id },
        data: {
          encryptedToken,
          githubLogin: identity.login,
          githubName: identity.name ?? null,
          avatarUrl: identity.avatarUrl ?? null,
        },
      });
    } else {
      await this.prisma.connection.create({
        data: {
          encryptedToken,
          githubLogin: identity.login,
          githubName: identity.name ?? null,
          avatarUrl: identity.avatarUrl ?? null,
        },
      });
    }
    this.github.clearCaches();
    return this.get();
  }

  async remove(confirm: boolean): Promise<{ ok: true }> {
    if (!confirm) {
      throw AppError.validation(
        'Disconnecting deletes all tracked repos and sessions — pass ?confirm=true to proceed',
      );
    }
    await this.prisma.connection.deleteMany();
    this.github.clearCaches();
    return { ok: true };
  }
}
