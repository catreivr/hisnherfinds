import { existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir } from 'node:os';
import { join } from 'node:path';

/** Pakai Chrome milik Playwright kalau ada, selain itu Remotion mengunduh punya sendiri. */
export function findBrowser() {
  const root = join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright');
  if (!existsSync(root)) return null;
  const versions = readdirSync(root).filter((name) => name.startsWith('chromium_headless_shell-')).sort();
  return versions.map((name) => join(root, name, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')).findLast((file) => existsSync(file)) ?? null;
}

/** Port kosong pilihan Windows sendiri. Bawaan Remotion (3000-3100) kadang dikunci Windows, jadi rendernya gagal. */
export const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer().on('error', reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
