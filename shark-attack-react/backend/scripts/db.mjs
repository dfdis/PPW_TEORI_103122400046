import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';

const action = process.argv[2] ?? 'status';
const binDir = 'D:\\Program Files\\PostgreSQL\\19\\bin';
const pgCtl = join(binDir, 'pg_ctl.exe');
const pgIsReady = join(binDir, 'pg_isready.exe');
const localAppData = process.env.LOCALAPPDATA ?? '';
const dataDir = join(localAppData, 'shark-attack-pgdata');
const logFile = join(localAppData, 'shark-attack-pg.log');

function isReady() {
  const res = spawnSync(pgIsReady, ['-h', '127.0.0.1', '-p', '5433'], {
    stdio: 'ignore',
  });
  return res.status === 0;
}

if (action === 'start') {
  if (isReady()) {
    console.log('PostgreSQL server is already running on 127.0.0.1:5433.');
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
      console.log('PostgreSQL server started on 127.0.0.1:5433.');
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
