import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = 'http://localhost:3000';

const turboArgs = ['exec', 'turbo', 'run', 'dev', '--filter=web', '--ui=stream'];

/** Windows는 cmd에서 pnpm.cmd 호출, 그 외는 PATH의 pnpm (루트 .npmrc의 pm-on-fail 적용) */
const devProcess =
  process.platform === 'win32'
    ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'pnpm.cmd', ...turboArgs], {
        cwd: repoRoot,
        stdio: 'inherit',
        env: process.env,
      })
    : spawn('pnpm', turboArgs, {
        cwd: repoRoot,
        stdio: 'inherit',
        env: process.env,
      });

let opened = false;

const openBrowser = () => {
  if (process.platform === 'win32') {
    spawn('cmd.exe', ['/c', 'start', '""', url], { stdio: 'ignore', detached: true }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
  } else {
    spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
  }
};

const pollServer = async () => {
  if (opened) {
    return;
  }

  try {
    const response = await fetch(url);
    if (response.ok) {
      opened = true;
      openBrowser();
    }
  } catch {
    // The server is still starting.
  }

  if (!opened) {
    setTimeout(pollServer, 500);
  }
};

setTimeout(pollServer, 500);

devProcess.on('exit', code => {
  process.exitCode = code ?? 0;
});
