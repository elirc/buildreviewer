// Wrapper around the Prisma CLI that loads the repo-root .env and applies the
// default DATABASE_URL so `npm run db:migrate` works with only APP_SECRET set.
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const repoRoot = path.join(__dirname, '..', '..', '..');
require('dotenv').config({ path: path.join(repoRoot, '.env') });

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:../../../data/reviewdeck.db';
}

// Relative sqlite paths resolve against the schema directory; make sure the
// data directory exists before Prisma tries to touch the file.
fs.mkdirSync(path.join(repoRoot, 'data'), { recursive: true });

const result = spawnSync('npx', ['prisma', ...process.argv.slice(2)], {
  stdio: 'inherit',
  shell: true,
  cwd: path.join(__dirname, '..'),
});
process.exit(result.status ?? 1);
