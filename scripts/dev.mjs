import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function launch(name, cwd) {
  const proc = spawn(npmCmd, ['run', 'dev'], {
    cwd,
    stdio: 'inherit',
    shell: isWin,
  });

  proc.on('exit', (code) => {
    console.log(`[dev] ${name} exited with code ${code ?? 0}`);
  });

  return proc;
}

const backend = launch('backend', path.join(rootDir, 'backend'));
const frontend = launch('frontend', path.join(rootDir, 'frontend'));

function shutdown() {
  backend.kill('SIGINT');
  frontend.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
