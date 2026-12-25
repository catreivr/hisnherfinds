// Dijalankan sebagai proses terpisah, karena paket ini membawa versi sharp sendiri yang bentrok dengan sharp di project.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { removeBackground } from '@imgly/background-removal-node';

for (const path of process.argv.slice(2)) {
  const result = await removeBackground(pathToFileURL(path).href, { model: 'medium', output: { format: 'image/png' } });
  await writeFile(path.replace('.png', '.cut.png'), Buffer.from(await result.arrayBuffer()));
}
