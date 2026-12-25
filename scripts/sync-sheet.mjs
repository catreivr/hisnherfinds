import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { parseSheet } from './parse-sheet.mjs';

const DATA = new URL('../src/data/products.json', import.meta.url);
const IMAGES = new URL('../public/images/', import.meta.url);
const SIZE = 720;
const PADDING = 48;
// Sedikit di atas 255 supaya noise JPEG di latar ikut jadi putih bersih.
const WHITE = 257;
// Naikkan kalau cara olah foto berubah, supaya semua foto dibuat ulang.
const PHOTO_VERSION = 2;

const warn = (message) => console.log(process.env.GITHUB_ACTIONS ? `::warning::${message}` : `! ${message}`);

async function download(sheetId) {
  const response = await fetch(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(sheetId)}/export?format=xlsx`, {
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('spreadsheetml')) {
    throw new Error(`Sheet tidak bisa diunduh (HTTP ${response.status}). Cek aksesnya masih "Anyone with the link".`);
  }
  return response.arrayBuffer();
}

/** Warna latar foto dari piksel tepinya dan rata atau tidaknya. Null kalau latarnya gelap atau ramai. */
async function studioBackground(photo) {
  const side = 64;
  const pixels = await sharp(photo).rotate().flatten({ background: '#fff' }).resize(side, side, { fit: 'fill' }).raw().toBuffer();
  const border = [];
  for (let i = 0; i < side * side; i++) {
    const x = i % side;
    const y = Math.floor(i / side);
    if (x === 0 || y === 0 || x === side - 1 || y === side - 1) border.push([...pixels.subarray(i * 3, i * 3 + 3)]);
  }
  const color = [0, 1, 2].map((c) => border.map((pixel) => pixel[c]).sort((a, b) => a - b)[border.length >> 1]);
  const alike = border.filter((pixel) => pixel.every((value, c) => Math.abs(value - color[c]) < 16));
  if (Math.min(...color) < 190 || alike.length / border.length <= 0.6) return null;
  const darker = alike.filter((pixel) => pixel.some((value, c) => (value * WHITE) / color[c] < 250));
  return { color, uneven: darker.length / alike.length > 0.05 };
}

/** Putihkan sisa latar yang tidak rata: hanya area terang tanpa warna yang tersambung ke tepi foto. */
async function clearUnevenBackground(photo) {
  const { data, info } = await sharp(photo).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const seen = new Uint8Array(width * height);
  const queue = [];
  const visit = (x, y) => {
    const at = y * width + x;
    if (x < 0 || y < 0 || x >= width || y >= height || seen[at]) return;
    const [r, g, b] = data.subarray(at * channels, at * channels + 3);
    const low = Math.min(r, g, b);
    if (low < 224 || Math.max(r, g, b) - low > 18) return;
    seen[at] = 1;
    queue.push(at);
    const lift = Math.min((low - 224) / 14, 1);
    for (let c = 0; c < 3; c++) data[at * channels + c] += (255 - data[at * channels + c]) * lift;
  };
  for (let x = 0; x < width; x++) { visit(x, 0); visit(x, height - 1); }
  for (let y = 0; y < height; y++) { visit(0, y); visit(width - 1, y); }
  while (queue.length) {
    const at = queue.pop();
    const x = at % width;
    const y = (at - x) / width;
    visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1);
  }
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

/**
 * Foto studio: latarnya dibuat putih, tepinya dibuang, produknya ditaruh di tengah supaya ukurannya seragam.
 * Foto dengan latar ramai dibiarkan penuh satu kotak.
 */
async function writePhoto(photo, file) {
  const background = await studioBackground(photo);
  let image = sharp(photo).rotate().flatten({ background: '#fff' });
  if (background) {
    const inner = SIZE - PADDING * 2;
    let white = await image.linear(background.color.map((value) => WHITE / value), [0, 0, 0]).png().toBuffer();
    if (background.uneven) white = await clearUnevenBackground(white);
    image = sharp(white)
      .trim({ background: '#fff', threshold: 26 })
      .resize(inner, inner, { fit: 'contain', background: '#fff' })
      .extend({ top: PADDING, bottom: PADDING, left: PADDING, right: PADDING, background: '#fff' });
  } else {
    image = image.resize(SIZE, SIZE, { fit: 'cover' });
  }
  await writeFile(file, await image.webp({ quality: 82 }).toBuffer());
}

const sheetId = process.env.SHEET_ID;
if (!sheetId) throw new Error('SHEET_ID belum diisi. Lokal: file .env. GitHub: Settings > Secrets and variables > Actions.');

const previous = JSON.parse(await readFile(DATA, 'utf8').catch(() => '[]'));
const { products, skipped } = parseSheet(await download(sheetId));

for (const { row, name, reason } of skipped) warn(`Baris ${row} (${name}) dilewati: ${reason}`);
for (const { number, name, category } of products) if (!category) warn(`#${number} (${name}) belum punya kategori`);

if (products.length === 0 || products.length < previous.length / 2) {
  if (!process.argv.includes('--force')) {
    throw new Error(`Produk turun dari ${previous.length} ke ${products.length}. Sync dibatalkan; pakai --force kalau memang disengaja.`);
  }
}

await mkdir(IMAGES, { recursive: true });
const existing = new Set(await readdir(IMAGES));
const next = [];
const queue = products.map(({ photo, ...product }) => {
  const image = `${createHash('sha256').update(`v${PHOTO_VERSION}`).update(photo).digest('hex').slice(0, 12)}.webp`;
  next.push({ ...product, image });
  return { photo, image, number: product.number };
});
const todo = [...new Map(queue.filter(({ image }) => !existing.has(image)).map((job) => [job.image, job])).values()];
const created = todo.length;

await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = todo.pop(); job; job = todo.pop()) {
      await writePhoto(job.photo, new URL(job.image, IMAGES)).catch((error) => {
        throw new Error(`Foto #${job.number} gagal diolah: ${error.message}`);
      });
    }
  }),
);

const temporary = new URL('products.json.tmp', DATA);
await mkdir(new URL('.', DATA), { recursive: true });
await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`);
await rename(temporary, DATA);

const used = new Set(next.map(({ image }) => image));
const unused = [...existing].filter((file) => /^[0-9a-f]{12}\.webp$/.test(file) && !used.has(file));
await Promise.all(unused.map((file) => rm(new URL(file, IMAGES))));

console.log(`${next.length} produk, ${created} foto baru, ${unused.length} foto lama dihapus.`);
