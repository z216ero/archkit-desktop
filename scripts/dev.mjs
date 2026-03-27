import { spawn } from 'node:child_process';
import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const children = [];

function spawnProcess(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      ...options.env,
    },
    cwd: options.cwd ?? process.cwd(),
  });

  children.push(child);
  return child;
}

function waitForExit(child) {
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Process exited with code ${code}`));
    });
  });
}

async function isPortFree(port) {
  return await new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => {
      server.close(() => resolve(true));
    });
  });
}

async function findFreePort(startPort = 5173, endPort = 5199) {
  for (let port = startPort; port <= endPort; port += 1) {
    if (await isPortFree(port)) {
      return port;
    }
  }

  throw new Error(`No free port found between ${startPort} and ${endPort}`);
}

async function waitForHttp(url, timeoutMs = 30000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Keep polling until the renderer dev server is ready.
    }

    await delay(500);
  }

  throw new Error(`Timed out waiting for ${url}`);
}

function cleanup() {
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
}

process.on('SIGINT', () => {
  cleanup();
  process.exit(130);
});

process.on('SIGTERM', () => {
  cleanup();
  process.exit(143);
});

async function main() {
  const port = await findFreePort();
  const devServerUrl = `http://127.0.0.1:${port}`;

  const renderer = spawnProcess('npm', ['run', 'dev:renderer', '--', '--port', String(port), '--strictPort', 'true']);
  const initialBuild = spawnProcess('npm', ['run', 'build:node']);
  await waitForExit(initialBuild);

  const nodeWatcher = spawnProcess('npm', ['run', 'dev:node']);
  await waitForHttp(devServerUrl);

  const electron = spawnProcess('npm', ['run', 'electron:dev'], {
    env: {
      VITE_DEV_SERVER_URL: devServerUrl,
    },
  });

  const exitCode = await Promise.race([
    waitForExit(renderer).then(() => 0),
    waitForExit(nodeWatcher).then(() => 0),
    waitForExit(electron).then(() => 0),
  ]);

  cleanup();
  process.exit(exitCode);
}

main().catch((error) => {
  console.error(error);
  cleanup();
  process.exit(1);
});

