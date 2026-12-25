import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';

// Tanpa ini sharp menahan file yang habis dibaca, jadi folder sementara gagal dihapus di Windows.
sharp.cache(false);

const run = promisify(execFile);
const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const MANIFEST = path('data/foto.json');
const EDGE = 22;

export const photoHash = (photo) => createHash('sha256').update(photo).digest('hex').slice(0, 12);

/** Buang bercak kecil yang lepas dari barangnya, misalnya sisa tulisan atau garis ukuran. */
async function dropSpecks(png) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const label = new Int32Array(w * h);
  const size = [0];
  for (let start = 0; start < w * h; start++) {
    if (label[start] || data[start * 4 + 3] < 24) continue;
    const id = size.push(0) - 1;
    const queue = [start];
    label[start] = id;
    while (queue.length) {
      const at = queue.pop();
      const x = at % w;
      size[id]++;
      for (const next of [x ? at - 1 : -1, x < w - 1 ? at + 1 : -1, at - w, at + w]) {
        if (next < 0 || next >= w * h || label[next] || data[next * 4 + 3] < 24) continue;
        label[next] = id;
        queue.push(next);
      }
    }
  }
  const biggest = size.reduce((a, b) => Math.max(a, b));
  if (biggest < w * h * 0.01) throw new Error('barangnya tidak ketemu di foto');
  for (let i = 0; i < w * h; i++) if (size[label[i]] < biggest * 0.05) data[i * 4 + 3] = 0;
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer();
}

/** Simpan dua versi: polos buat chat dan carousel, dan stiker bertepi putih buat gacha. */
export async function saveCutout(number, png) {
  const item = await dropSpecks(png);
  const { width, height } = await sharp(item).webp({ quality: 92, alphaQuality: 95 }).toFile(path(`public/${number}.webp`));
  const padded = await sharp(item).resize(620, 620, { fit: 'inside' }).extend({ top: EDGE, bottom: EDGE, left: EDGE, right: EDGE, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const size = await sharp(padded).metadata();
  const edge = await sharp(padded).extractChannel(3).blur(7).linear(14, -110).toColourspace('b-w').raw().toBuffer();
  const white = await sharp({ create: { width: size.width, height: size.height, channels: 3, background: '#fff' } })
    .joinChannel(edge, { raw: { width: size.width, height: size.height, channels: 1 } })
    .png()
    .toBuffer();
  await sharp(white).composite([{ input: padded }]).webp({ quality: 92, alphaQuality: 95 }).toFile(path(`public/stiker/${number}.webp`));
  return Number((width / height).toFixed(4));
}

/** Potong background foto yang baru atau berubah. Yang fotonya tetap dilewati. */
export async function updatePhotos(products) {
  const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, 'utf8')) : {};
  const stale = products.filter(({ number, photo }) => manifest[number]?.photo !== photoHash(photo) || !existsSync(path(`public/stiker/${number}.webp`)));
  const failed = [];
  for (const { number, photo } of stale) {
    const folder = await mkdtemp(join(tmpdir(), 'potong-'));
    try {
      const source = join(folder, 'foto.png');
      await sharp(photo).rotate().flatten({ background: '#fff' }).resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).png().toFile(source);
      await run(process.execPath, [path('scripts/cutout.mjs'), source], { timeout: 180_000 });
      manifest[number] = { photo: photoHash(photo), ratio: await saveCutout(number, await readFile(join(folder, 'foto.cut.png'))) };
      await writeFile(MANIFEST, JSON.stringify(manifest, null, 1));
    } catch (error) {
      failed.push({ number, reason: error.message.split('\n')[0] });
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  }
  return { manifest, cut: stale.map(({ number }) => number).filter((number) => !failed.some((entry) => entry.number === number)), failed };
}

/** Lembar kecil berisi beberapa gambar, buat dicek sekali lihat. */
export async function contactSheet(images, output, { columns, width, height, background = '#2f5fe3' }) {
  const layers = await Promise.all(
    images.map(async ({ input, label }, i) => {
      const left = (i % columns) * width;
      const top = Math.floor(i / columns) * (height + 30);
      const text = Buffer.from(`<svg width="${width}" height="30"><text x="8" y="23" font-size="22" font-family="Arial" fill="#fff">${label}</text></svg>`);
      return [
        { input: text, left, top },
        { input: await sharp(input).resize(width - 10, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(), left: left + 5, top: top + 30 },
      ];
    }),
  );
  await sharp({ create: { width: width * columns, height: Math.ceil(images.length / columns) * (height + 30), channels: 3, background } })
    .composite(layers.flat())
    .jpeg({ quality: 86 })
    .toFile(output);
}
