// node scripts/make.mjs <folder>: periksa hasil/<folder>/konten.json, lalu render video atau slide-nya.
// --cek cuma memeriksa isinya, --caption cuma menulis ulang caption.txt dan judul.txt.
import { execFile } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { SAFE, SAFE_SLIDE } from '../src/layout.js';
import { bodyShape, contactSheet } from './photos.mjs';
import { captionText, checkSpec, gachaPool, GACHA_KINDS, isBrooch, numbersOf } from './rules.mjs';
import { localDate } from './sheet.mjs';

const run = promisify(execFile);
const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const folder = (process.argv[2] ?? '').replace(/\\/g, '/').replace(/\/$/, '').split('/').pop();
const checkOnly = process.argv.includes('--cek');
const quit = (message) => {
  console.log(message);
  process.exit(1);
};

if (!folder || !existsSync(path(`hasil/${folder}/konten.json`))) quit('Folder atau konten.json tidak ada. Contoh: node scripts/make.mjs 2026-12-25-chat-dinner');
if (!existsSync(path('data/barang.json'))) quit('Jalankan node scripts/data.mjs dulu.');
const { date, items } = JSON.parse(await readFile(path('data/barang.json'), 'utf8'));
if (date !== localDate()) quit('Data barangnya dari hari lain. Jalankan node scripts/data.mjs dulu.');

const readSpec = async (name) => ({ ...JSON.parse(await readFile(path(`hasil/${name}/konten.json`), 'utf8')), folder: name });
const others = (await readdir(path('hasil'))).filter((name) => name !== folder && existsSync(path(`hasil/${name}/konten.json`)));
const spec = await readSpec(folder);
const problems = checkSpec(spec, items, await Promise.all(others.map(readSpec)));
if (problems.length) quit(`BELUM BISA:\n${problems.map((text) => `- ${text}`).join('\n')}`);
const numbers = numbersOf(spec);
console.log(`Isi oke. Nomor buat sheet: ${numbers.join(', ')}`);
if (checkOnly) process.exit(0);
if (process.argv.includes('--caption')) {
  await writeTexts();
  console.log(`Caption diperbarui: hasil/${folder}/caption.txt`);
  process.exit(0);
}

/** Post foto di TikTok punya kolom judul sendiri, jadi judulnya dipisah supaya tinggal disalin. */
async function writeTexts() {
  await writeFile(path(`hasil/${folder}/caption.txt`), captionText(spec));
  if (spec.postTitle) await writeFile(path(`hasil/${folder}/judul.txt`), `${spec.postTitle.trim()}\n`);
}

/** Data barang yang dibutuhin buat ngatur ukurannya. */
const sized = async (list) =>
  Object.fromEntries(
    await Promise.all(
      list.map(async (number) => {
        const { name, category, kind, ratio, code } = items[number];
        return [number, { name, category, kind, ratio, code, ...(await bodyShape(number, kind)) }];
      }),
    ),
  );

const PROPS = {
  Chat: () => ({ title: spec.title, messages: spec.messages, owner: spec.owner ?? 'her', ending: spec.ending ?? 'typing', palette: spec.palette, numbers }),
  Gacha: async () => ({
    items: await sized(GACHA_KINDS[spec.category].flatMap((kind) => gachaPool(items, spec.category, kind))),
    texts: spec.texts,
    palette: spec.palette,
    seed: [...folder].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7),
    rows: GACHA_KINDS[spec.category].map((kind) => {
      const pool = gachaPool(items, spec.category, kind);
      return { kind, pool, final: spec.finals.find((number) => pool.includes(number)) };
    }),
  }),
  'Isi Tas': () => ({ title: spec.title, owner: spec.owner, bag: spec.bag, items: spec.items.map((item) => ({ ...item, name: items[item.n].name, kind: items[item.n].kind, ratio: items[item.n].ratio })), answer: spec.answer, punch: spec.punch, close: spec.close }),
  Dirombak: async () => ({ items: await sized(numbers), title: spec.title, before: spec.before, after: spec.after, brooch: isBrooch(items[spec.after.Aksesori]), lines: spec.lines }),
  'Cowok vs cewek': () => {
    const thing = (n) => ({ n, name: items[n].name, kind: items[n].kind, ratio: items[n].ratio });
    return { title: spec.title, his: thing(spec.his), bag: thing(spec.bag), items: spec.items.map(({ n, text }) => ({ ...thing(n), text })), who: spec.who, answer: spec.answer, close: spec.close, tag: spec.tag };
  },
  // Contoh di slide terakhir didahuluin yang udah ada kodenya, supaya orang lihat cara pakainya.
  Carousel: async () => ({ title: spec.title, cover: spec.cover, pages: spec.pages, layout: spec.layout ?? 'kategori', notes: spec.notes ?? {}, example: spec.example ?? numbers.find((number) => items[number].code) ?? spec.cover, items: await sized(numbers) }),
};

/** Pakai Chrome milik Playwright kalau ada, selain itu Remotion mengunduh punya sendiri. */
function findBrowser() {
  const root = join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'), 'ms-playwright');
  if (!existsSync(root)) return null;
  const versions = readdirSync(root).filter((name) => name.startsWith('chromium_headless_shell-')).sort();
  return versions.map((name) => join(root, name, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')).findLast((file) => existsSync(file)) ?? null;
}

/** Port kosong pilihan Windows sendiri. Bawaan Remotion (3000-3100) kadang dikunci Windows, jadi rendernya gagal. */
const freePort = () =>
  new Promise((resolve, reject) => {
    const server = createServer().on('error', reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });

const target = path(`hasil/${folder}`);
const work = await mkdtemp(join(tmpdir(), 'konten-'));
const started = Date.now();

async function render() {
  const browserExecutable = findBrowser();
  if (!browserExecutable) await ensureBrowser();
  const serveUrl = await bundle({ entryPoint: path('src/index.jsx'), publicDir: path('public'), outDir: join(work, 'bundle') });
  const inputProps = await PROPS[spec.format]();
  const common = { serveUrl, inputProps, browserExecutable, port: await freePort() };

  if (spec.format === 'Carousel') {
    const composition = await selectComposition({ ...common, id: 'Carousel' });
    const files = [];
    for (let page = 0; page < spec.pages.length + 2; page++) {
      const output = join(work, `slide-${page + 1}.png`);
      await renderStill({ ...common, inputProps: { ...inputProps, page }, composition: { ...composition, props: { ...inputProps, page } }, output, imageFormat: 'png' });
      files.push(output);
    }
    await contactSheet(files.map((input, i) => ({ input, label: `slide ${i + 1}` })), join(work, 'cek.jpg'), { columns: Math.min(files.length, 3), width: 560, height: 700, background: '#444', safe: SAFE_SLIDE });
    return [...files, join(work, 'cek.jpg')];
  }

  const composition = await selectComposition({ ...common, id: { 'Cowok vs cewek': 'CowokCewek' }[spec.format] ?? spec.format.replace(' ', '') });
  const output = join(work, 'video.mp4');
  await renderMedia({ ...common, composition, codec: 'h264', crf: 17, colorSpace: 'bt709', imageFormat: 'jpeg', jpegQuality: 92, outputLocation: output });

  const cli = path('node_modules/@remotion/cli/remotion-cli.js');
  const { stdout } = await run(process.execPath, [cli, 'ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,nb_frames', '-of', 'json', output], { cwd: path('') });
  const streams = JSON.parse(stdout.slice(stdout.indexOf('{'))).streams;
  const video = streams.find((stream) => stream.codec_type === 'video');
  if (video?.width !== 1080 || video.height !== 1920 || Number(video.nb_frames) !== composition.durationInFrames || !streams.some((stream) => stream.codec_type === 'audio')) {
    throw new Error(`videonya tidak lengkap: ${JSON.stringify(streams)}`);
  }
  const seconds = composition.durationInFrames / composition.fps;
  // Semua frame dikecilin dulu, baru dipilih, supaya detik di labelnya persis.
  await run(process.execPath, [cli, 'ffmpeg', '-v', 'error', '-i', output, '-vf', 'scale=324:576', '-q:v', '3', join(work, 'cek-%04d.jpg')], { cwd: path('') });
  const shots = Array.from({ length: 18 }, (_, i) => Math.floor((i * composition.durationInFrames) / 18));
  await contactSheet(shots.map((frame) => ({ input: join(work, `cek-${String(frame + 1).padStart(4, '0')}.jpg`), label: `${(frame / composition.fps).toFixed(1)} dtk` })), join(work, 'cek.jpg'), { columns: 6, width: 270, height: 462, background: '#444', safe: SAFE });
  console.log(`Durasi ${seconds.toFixed(1)} detik.`);
  return [output, join(work, 'cek.jpg')];
}

try {
  const files = await render().catch((error) => {
    console.log(`Render pertama gagal (${error.message.split('\n')[0]}), dicoba sekali lagi.`);
    return render();
  });
  // Hasil lama baru diganti setelah semuanya jadi.
  for (const name of await readdir(target)) if (/^(video\.mp4|slide-\d+\.png|cek\.jpg|caption\.txt|judul\.txt)$/.test(name)) await rm(join(target, name));
  for (const file of files) await rename(file, join(target, file.split(/[\\/]/).pop())).catch(async (error) => {
    if (error.code !== 'EXDEV') throw error;
    await writeFile(join(target, file.split(/[\\/]/).pop()), await readFile(file));
  });
  await writeTexts();
  const size = (await Promise.all((await readdir(target)).map(async (name) => `${name} ${((await stat(join(target, name))).size / 1e6).toFixed(1)} MB`))).join(', ');
  console.log(`JADI dalam ${Math.round((Date.now() - started) / 1000)} detik: hasil/${folder}\n${size}`);
} catch (error) {
  console.log(`GAGAL RENDER: ${error.message}`);
  process.exitCode = 1;
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
}
