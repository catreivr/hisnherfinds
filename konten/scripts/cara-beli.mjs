// node scripts/cara-beli.mjs: bikin Carousel "Cara beli" buat di-pin di profil, hasilnya di hasil/cara-beli.
// Dibikin ulang cuma kalau tampilan webnya berubah. Potret webnya ada di public/cara-beli-*.webp.
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { SAFE_SLIDE } from '../src/layout.js';
import { findBrowser, freePort } from './browser.mjs';
import { contactSheet } from './photos.mjs';

const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const TITLE = 'Cara beli barang di akun ini, cuma 4 langkah';
const CAPTION = 'Cara beli barang di akun ini. Lihat nomornya, buka webnya, ketik nomornya, lalu klik fotonya.\n\n#carabeli #carabelanja #racunshopee #shopeefinds #outfitcewek\n';

if (!existsSync(path('data/barang.json'))) {
  console.log('Jalankan node scripts/data.mjs dulu.');
  process.exit(1);
}
const { items } = JSON.parse(await readFile(path('data/barang.json'), 'utf8'));
const { CaraBeli } = JSON.parse(await readFile(path('src/contoh.json'), 'utf8'));
const inputProps = { ...CaraBeli, price: items[CaraBeli.number].price, cover: CaraBeli.cover.map((item) => ({ ...item, price: items[item.number].price })) };

const browserExecutable = findBrowser();
if (!browserExecutable) await ensureBrowser();
const work = await mkdtemp(join(tmpdir(), 'cara-beli-'));
const target = path('hasil/cara-beli');
try {
  const serveUrl = await bundle({ entryPoint: path('src/index.jsx'), publicDir: path('public'), outDir: join(work, 'bundle') });
  const composition = await selectComposition({ serveUrl, inputProps, browserExecutable, port: await freePort(), id: 'CaraBeli' });
  await mkdir(target, { recursive: true });
  const files = [];
  for (let page = 0; page < 5; page++) {
    const props = { ...inputProps, page };
    const output = join(target, `slide-${page + 1}.png`);
    await renderStill({ serveUrl, inputProps: props, composition: { ...composition, props }, browserExecutable, port: await freePort(), output, imageFormat: 'png' });
    files.push(output);
  }
  await contactSheet(files.map((input, i) => ({ input, label: `slide ${i + 1}` })), join(target, 'cek.jpg'), { columns: 3, width: 560, height: 700, background: '#444', safe: SAFE_SLIDE });
  await writeFile(join(target, 'judul.txt'), `${TITLE}\n`);
  await writeFile(join(target, 'caption.txt'), CAPTION);
  console.log('JADI: hasil/cara-beli');
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}
