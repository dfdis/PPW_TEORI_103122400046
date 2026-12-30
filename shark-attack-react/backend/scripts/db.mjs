import 'dotenv/config';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.NODE_ENV === 'production' || process.platform !== 'win32') {
  console.log(
    'Skipping local PostgreSQL helper script (non-Windows or production environment).',
  );
  process.exit(0);
}

const action = process.argv[2] ?? 'status';
const binDir =
  process.env.LOCAL_PG_BIN_DIR ?? 'D:\\Program Files\\PostgreSQL\\19\\bin';
const pgHost = process.env.LOCAL_PG_HOST ?? '127.0.0.1';
const pgPort = process.env.LOCAL_PG_PORT ?? '5433';
const pgCtl = join(binDir, 'pg_ctl.exe');
const pgIsReady = join(binDir, 'pg_isready.exe');
const localAppData = process.env.LOCALAPPDATA ?? '';
const dataDir =
  process.env.LOCAL_PG_DATA_DIR ?? join(localAppData, 'shark-attack-pgdata');
const logFile =
  process.env.LOCAL_PG_LOG_FILE ?? join(localAppData, 'shark-attack-pg.log');

if (!existsSync(pgCtl) || !existsSync(pgIsReady)) {
  console.log(
    `Local PostgreSQL binaries not found at "${binDir}". Assuming managed/external DATABASE_URL is used.`,
  );
  process.exit(0);
}

function isReady() {
  const res = spawnSync(pgIsReady, ['-h', pgHost, '-p', pgPort], {
    stdio: 'ignore',
  });
  return res.status === 0;
}

if (action === 'start') {
  if (isReady()) {
    console.log(
      `PostgreSQL server is already running on ${pgHost}:${pgPort}.`,
    );
    process.exit(0);
  }

  const child = spawn(pgCtl, ['-D', dataDir, '-l', logFile, 'start'], {
    detached: true,
    windowsHide: true,
    stdio: 'ignore',
  });
  child.unref();

  const deadline = Date.now() + 15000;
  const waitBuffer = new Int32Array(new SharedArrayBuffer(4));

  while (Date.now() < deadline) {
    if (isReady()) {
      console.log(`PostgreSQL server started on ${pgHost}:${pgPort}.`);
      process.exit(0);
    }
    Atomics.wait(waitBuffer, 0, 0, 250);
  }

  console.error(
    'Timed out waiting for PostgreSQL server to start. Check:',
    logFile,
  );
  process.exit(1);
}

const result = spawnSync(pgCtl, ['-D', dataDir, action], { stdio: 'inherit' });
process.exit(result.status ?? 0);
