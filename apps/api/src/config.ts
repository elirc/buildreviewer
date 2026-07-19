import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { z } from 'zod';

// apps/api/src (dev) and apps/api/dist (built) sit at the same depth.
export const REPO_ROOT = path.join(__dirname, '..', '..', '..');

const envSchema = z.object({
  APP_SECRET: z
    .string({ required_error: 'APP_SECRET is required — it encrypts your GitHub token at rest' })
    .min(16, 'APP_SECRET must be at least 16 characters'),
  DATABASE_URL: z.string().default('file:../../../data/reviewdeck.db'),
  PORT: z.coerce.number().int().positive().default(51515),
  HOST: z.string().default('127.0.0.1'),
  GITHUB_API_BASE: z.string().url().default('https://api.github.com'),
});

export type AppConfig = z.infer<typeof envSchema>;

let cached: AppConfig | null = null;

export function loadConfig(): AppConfig {
  if (cached) return cached;
  dotenv.config({ path: path.join(REPO_ROOT, '.env') });
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.') || 'env'}: ${i.message}`);
    // eslint-disable-next-line no-console
    console.error(
      `\nReviewDeck cannot start — invalid environment:\n${lines.join('\n')}\n\n` +
        `Copy .env.example to .env in the repo root and set the missing values.\n`,
    );
    process.exit(1);
  }
  cached = result.data;
  // Prisma resolves relative sqlite paths against the schema directory.
  process.env.DATABASE_URL = cached.DATABASE_URL;
  fs.mkdirSync(path.join(REPO_ROOT, 'data'), { recursive: true });
  return cached;
}

/** Test hook: allows integration tests to load a config pointing at a temp db. */
export function overrideConfigForTests(partial: Partial<AppConfig>): void {
  cached = { ...loadConfigDefaultsForTests(), ...partial };
  process.env.DATABASE_URL = cached.DATABASE_URL;
}

function loadConfigDefaultsForTests(): AppConfig {
  return {
    APP_SECRET: 'test-secret-test-secret',
    DATABASE_URL: 'file:./test.db',
    PORT: 0,
    HOST: '127.0.0.1',
    GITHUB_API_BASE: 'https://api.github.com',
  };
}
