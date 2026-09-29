// Creates a fresh throwaway SQLite database for the integration tests.
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

module.exports = async function globalSetup() {
  const apiDir = path.join(__dirname, '..');
  const dataDir = path.join(apiDir, 'test-data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbFile = path.join(dataDir, 'test.db');
  if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);

  const result = spawnSync(process.execPath, [require.resolve('prisma'), 'db', 'push', '--skip-generate'], {
    cwd: apiDir,
    stdio: 'inherit',
    windowsHide: true,
    env: { ...process.env, DATABASE_URL: 'file:../test-data/test.db' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('prisma db push failed for test database');
};
