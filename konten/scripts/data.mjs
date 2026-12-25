// Ringkasan sheet buat Claude: permintaan, stok, dan barang yang enak dipakai hari ini.
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { contactSheet, updatePhotos } from './photos.mjs';
import { checkRequest, pickFormats, SPECIALS } from './rules.mjs';
import { daysBetween, localDate, readSheet, STATUSES } from './sheet.mjs';

const PER_RUN = 3;
const STOCK_LIMIT = 6;
const REST_DAYS = 3;
const THEME_DAYS = 7;
const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const today = localDate();

await mkdir(path('hasil'), { recursive: true });
const { products, skipped, konten } = await readSheet();
const { manifest, cut, failed } = await updatePhotos(products);

const items = Object.fromEntries(
  products.filter(({ number }) => manifest[number]).map(({ number, name, category, kind, note, url }) => [number, { name, category, kind, note, url, ratio: manifest[number].ratio }]),
);
await writeFile(path('data/barang.json'), JSON.stringify({ date: today, items }, null, 1));

const made = konten.filter(({ status, date }) => ['Siap dicek', 'Ulang', 'Diposting'].includes(status) && date);
const lastUsed = {};
for (const { numbers, date } of made) for (const number of numbers) if (!(lastUsed[number] >= date)) lastUsed[number] = date;

const waiting = konten.filter(({ status }) => ['Minta', 'Ulang'].includes(status));
const later = waiting.filter(({ date, status }) => status === 'Minta' && date > today);
const requests = waiting.filter((entry) => !later.includes(entry)).map((entry) => ({ ...entry, problems: checkRequest(entry, items) }));
const doable = requests.filter(({ problems }) => !problems.length).length;
const stock = konten.filter(({ status }) => status === 'Siap dicek').length;
const todays = made.filter(({ date, folder, status }) => date === today && folder && status !== 'Ulang');
const doneToday = todays.length;
const own = Math.max(0, Math.min(PER_RUN - doable - doneToday, STOCK_LIMIT - stock - doable));
const taken = [...todays, ...requests.filter(({ status, problems }) => status === 'Minta' && !problems.length)].map(({ format }) => format);
const formats = pickFormats(made, today, taken).slice(0, own);
const replaced = ['Chat', 'Gacha'].find((format) => !taken.includes(format) && !formats.includes(format));

const print = (title, lines) => console.log(`\n## ${title}\n${lines.length ? lines.join('\n') : '(nggak ada)'}`);
console.log(`Hari ini ${today}, ${new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format()}`);
console.log(`Siap dicek: ${stock}. Udah dibikin hari ini: ${doneToday}.`);
console.log(`Kerjain ${Math.min(doable, PER_RUN)} permintaan, tandain ${requests.length - doable} gagal, lalu bikin ${formats.length} konten pilihan sendiri.`);
if (formats.length) console.log(`Format pilihan sendiri hari ini: ${formats.map((format) => (SPECIALS[format] && replaced ? `${format} (gantiin ${replaced}, posting di jamnya)` : format)).join(', ')}.`);

print(
  'Permintaan',
  requests.map((entry) => {
    const { problems } = entry;
    const about = [`baris ${entry.row}`, entry.status, entry.format, `nomor: ${entry.numbers.join(', ') || 'bebas'}`, `tema: ${entry.theme || 'bebas'}`, entry.note && `catatan: ${entry.note}`, entry.folder && `folder: ${entry.folder}`];
    return `- ${about.filter(Boolean).join(' | ')} => ${problems.length ? `GAGAL: ${problems.join('; ')}` : 'BISA'}`;
  }),
);
if (later.length) print('Permintaan buat hari lain, lewati dulu', later.map(({ row, date }) => `- baris ${row}, ${date}`));

const recent = made.filter(({ date }) => daysBetween(date, today) < THEME_DAYS);
print(`Tema ${THEME_DAYS} hari terakhir, jangan diulang`, recent.map(({ date, format, theme, numbers }) => `- ${date} ${format}: ${theme} (${numbers.join(', ')})`));

const folders = (await readdir(path('hasil'), { withFileTypes: true })).filter((entry) => entry.isDirectory()).map(({ name }) => name);
const specs = await Promise.all(folders.filter((name) => existsSync(path(`hasil/${name}/konten.json`))).map(async (name) => ({ name, spec: JSON.parse(await readFile(path(`hasil/${name}/konten.json`), 'utf8')) })));
const recentSpecs = specs.filter(({ name }) => !name.startsWith('contoh-')).sort((a, b) => b.name.localeCompare(a.name)).slice(0, 8);
print('Judul dan warna 8 konten terakhir', recentSpecs.map(({ name, spec }) => `- ${name}: ${[...(spec.title ?? spec.texts?.[0] ?? []), ...(spec.answer ?? [])].join(' ')}${spec.palette ? ` | ${spec.palette}` : ''}${spec.category ? ` | ${spec.category}` : ''}`));

const listed = new Set(konten.map(({ folder }) => folder).filter(Boolean));
const unlisted = specs.filter(({ name }) => !listed.has(name) && !name.startsWith('contoh-') && existsSync(path(`hasil/${name}/caption.txt`)));
if (unlisted.length) print('Udah jadi tapi belum dicatat di tab Konten', unlisted.map(({ name }) => `- ${name}`));

const age = (number) => (lastUsed[number] ? daysBetween(lastUsed[number], today) : Infinity);
const sorted = products.filter(({ number }) => items[number]).sort((a, b) => age(b.number) - age(a.number) || a.number - b.number);
print(
  'Barang, dari yang paling lama nggak muncul',
  sorted.map(({ number, name, category, kind, note }) => {
    const used = lastUsed[number] ? `${age(number)} hari lalu` : 'belum pernah';
    return `- ${number} ${name} | ${category ?? 'kategori kosong'} | ${kind ?? 'JENIS KOSONG'} | ${used}${age(number) < REST_DAYS ? ' (JANGAN DULU)' : ''}${note ? ` | ${note}` : ''}`;
  }),
);

const warnings = [
  ...failed.map(({ number, reason }) => `- foto #${number} gagal dipotong: ${reason}`),
  ...skipped.map(({ row, name, reason }) => `- "${name}" (baris ${row}) dilewati: ${reason}`),
  ...konten.filter(({ status }) => status && !STATUSES.includes(status)).map(({ row, status }) => `- tab Konten baris ${row}: status "${status}" nggak dikenal`),
];
if (warnings.length) print('Peringatan', warnings);
if (cut.length) {
  await contactSheet(cut.map((number) => ({ input: path(`public/stiker/${number}.webp`), label: `#${number}` })), path('data/foto-baru.jpg'), { columns: Math.min(cut.length, 5), width: 300, height: 300 });
  print('Foto baru dipotong, lihat data/foto-baru.jpg sebelum dipakai', cut.map((number) => `- ${number} ${items[number].name}`));
}
