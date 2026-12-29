// Ringkasan sheet buat Claude: permintaan, stok, dan barang yang enak dipakai hari ini.
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { contactSheet, updatePhotos } from './photos.mjs';
import { budgetOf, checkRequest, fillSlots, GROUPS, isSoldOut, isSportOnly, NOT_CLEAN, productCode, REST_DAYS, THEME_DAYS, underBudget } from './rules.mjs';
import { daysBetween, localDate, readSheet, STATUSES } from './sheet.mjs';

const PER_RUN = 2;
const STOCK_LIMIT = 4;
const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));
const today = localDate();

await mkdir(path('hasil'), { recursive: true });
const { products, skipped, konten } = await readSheet();
const { manifest, cut, failed } = await updatePhotos(products);

const items = Object.fromEntries(
  products.filter(({ number }) => manifest[number]).map(({ number, name, category, kind, note, url, price, code }) => [number, { name, category, kind, note, url, price, code: productCode(code), ratio: manifest[number].ratio }]),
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
const plans = konten.filter(({ status, date }) => status === 'Rencana' && date === today).map((entry) => ({ ...entry, problems: checkRequest(entry, items) }));
const slots = fillSlots(made, taken, plans.filter(({ problems }) => !problems.length)).slice(0, own);
const planned = slots.filter(({ row }) => row);
const picks = slots.filter(({ row }) => !row).map(({ format }) => format);

const print = (title, lines) => console.log(`\n## ${title}\n${lines.length ? lines.join('\n') : '(nggak ada)'}`);
console.log(`Hari ini ${today}, ${new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format()}`);
console.log(`Siap dicek: ${stock}. Udah dibikin hari ini: ${doneToday}.`);
console.log(`Kerjain ${Math.min(doable, PER_RUN)} permintaan, tandain ${requests.length - doable} gagal, bikin ${planned.length} dari rencana, lalu ${picks.length} pilihan sendiri.`);
if (picks.length) console.log(`Format pilihan sendiri hari ini: ${picks.join(', ')}.`);

const describe = (entry) => {
  const { problems } = entry;
  const about = [`baris ${entry.row}`, entry.status, entry.format, `nomor: ${entry.numbers.join(', ') || 'bebas'}`, `tema: ${entry.theme || 'bebas'}`, entry.note && `catatan: ${entry.note}`, entry.folder && `folder: ${entry.folder}`];
  return `- ${about.filter(Boolean).join(' | ')} => ${problems.length ? `GAGAL: ${problems.join('; ')}` : 'BISA'}`;
};
print('Permintaan', requests.map(describe));
print('Rencana hari ini', plans.map((entry) => `${describe(entry)}${!entry.problems.length && !planned.includes(entry) ? ', TAPI slotnya udah keisi, lewati' : ''}`));
if (later.length) print('Permintaan buat hari lain, lewati dulu', later.map(({ row, date }) => `- baris ${row}, ${date}`));

const recent = made.filter(({ date }) => daysBetween(date, today) < THEME_DAYS);
print(`Tema ${THEME_DAYS} hari terakhir, jangan diulang`, recent.map(({ date, format, theme, numbers }) => `- ${date} ${format}: ${theme} (${numbers.join(', ')})`));

const folders = (await readdir(path('hasil'), { withFileTypes: true })).filter((entry) => entry.isDirectory()).map(({ name }) => name);
const specs = await Promise.all(folders.filter((name) => existsSync(path(`hasil/${name}/konten.json`))).map(async (name) => ({ name, spec: JSON.parse(await readFile(path(`hasil/${name}/konten.json`), 'utf8')) })));
const recentSpecs = specs.filter(({ name }) => !name.startsWith('contoh-')).sort((a, b) => b.name.localeCompare(a.name)).slice(0, 8);
print('Judul 8 konten terakhir', recentSpecs.map(({ name, spec }) => `- ${name}: ${[...(spec.title ?? spec.texts?.[0] ?? []), ...(spec.answer ?? [])].join(' ')}${spec.palette ? ` | ${spec.palette}` : ''}${spec.category ? ` | ${spec.category}` : ''}`));

const listed = new Set(konten.map(({ folder }) => folder).filter(Boolean));
const unlisted = specs.filter(({ name }) => !listed.has(name) && !name.startsWith('contoh-') && existsSync(path(`hasil/${name}/caption.txt`)));
if (unlisted.length) print('Udah jadi tapi belum dicatat di tab Konten', unlisted.map(({ name }) => `- ${name}`));

const age = (number) => (lastUsed[number] ? daysBetween(lastUsed[number], today) : Infinity);
const ready = ({ number }) => items[number] && age(number) >= REST_DAYS && !isSoldOut(items[number]) && !NOT_CLEAN.includes(number);
const thisWeek = specs.filter(({ name }) => /^\d{4}/.test(name) && daysBetween(name.slice(0, 10), today) < THEME_DAYS);
const dated = specs.filter(({ name, spec }) => /^\d{4}/.test(name) && spec.group).map(({ name, spec }) => ({ date: name.slice(0, 10), group: spec.group }));
const budgeted = thisWeek.find(({ spec }) => spec.format === 'Carousel' && budgetOf(spec.postTitle));
print('Bahan Carousel satu kategori', [
  ...Object.entries(GROUPS).map(([name, fits]) => {
    const all = products.filter(({ number }) => items[number] && fits(items[number]));
    const free = all.filter(ready);
    const cheap = [100, 200].map((limit) => [limit, free.filter(({ price }) => underBudget(price, limit * 1000)).length]).filter(([, count]) => count >= 4);
    const last = dated.filter(({ group }) => group === name).map(({ date }) => date).sort().at(-1);
    const week = thisWeek.filter(({ spec }) => spec.group === name).length;
    return `- ${name}: terakhir ${last ?? 'belum pernah'}${week ? ` (${week} kali minggu ini)` : ''}, ${free.length} siap dari ${all.length}, ${free.filter(({ number }) => items[number].code).length} udah ada kodenya${cheap.map(([limit, count]) => `, ${count} masuk "under ${limit}k"`).join('')}${free.length < 4 ? ' (BELUM CUKUP)' : ''}`;
  }),
  budgeted ? `- Judul dengan budget: JANGAN DULU, udah dipakai di ${budgeted.name}` : '- Judul dengan budget: boleh, belum dipakai minggu ini',
  new Date().getDay() === 6 ? '- Hari ini Sabtu: giliran layout "satu bawahan", satu bawahan dan delapan atasan' : '- Layout hari ini: "kategori"',
]);
const sorted = products.filter(({ number }) => items[number]).sort((a, b) => age(b.number) - age(a.number) || a.number - b.number);
print(
  'Barang, dari yang paling lama nggak muncul',
  sorted.map(({ number, name, category, kind, note, price, commission }) => {
    const used = lastUsed[number] ? `${age(number)} hari lalu` : 'belum pernah';
    const flag = isSoldOut(items[number]) ? ' (STOK HABIS)' : age(number) < REST_DAYS ? ' (JANGAN DULU)' : NOT_CLEAN.includes(number) ? ' (FOTO KURANG BERSIH, cuma buat Chat)' : '';
    return `- ${number} ${name} | ${category ?? 'kategori kosong'} | ${kind ?? 'JENIS KOSONG'} | ${price ? `${Math.round(price / 1000)}rb` : 'HARGA KOSONG'} | ${items[number].code ?? 'belum ada kode'}${commission ? ` | komisi ${commission.replace('%', '')}%` : ''} | ${used}${flag}${isSportOnly(items[number]) ? ' (CUMA BUAT OLAHRAGA)' : ''}${note ? ` | ${note}` : ''}`;
  }),
);

const codes = products.filter(({ code }) => code);
const twice = codes.filter(({ number, code }) => codes.some((other) => other.number < number && productCode(other.code) === productCode(code)));
console.log(`\nKode Produk keisi ${codes.length} dari ${products.length} barang.`);
const warnings = [
  ...codes.filter(({ code }) => !productCode(code)).map(({ number, code }) => `- Kode Produk #${number} "${code}" salah, harus 9 huruf kayak ABC-DEF-GHI`),
  ...twice.map(({ number, code }) => `- Kode Produk #${number} "${code}" sama dengan barang lain`),
  ...failed.map(({ number, reason }) => `- foto #${number} gagal dipotong: ${reason}`),
  ...skipped.map(({ row, name, reason }) => `- "${name}" (baris ${row}) dilewati: ${reason}`),
  ...konten.filter(({ status }) => status && !STATUSES.includes(status)).map(({ row, status }) => `- tab Konten baris ${row}: status "${status}" nggak dikenal`),
];
if (warnings.length) print('Peringatan', warnings);
if (cut.length) {
  await contactSheet(cut.map((number) => ({ input: path(`public/stiker/${number}.webp`), label: `#${number}` })), path('data/foto-baru.jpg'), { columns: Math.min(cut.length, 5), width: 300, height: 300 });
  print('Foto baru dipotong, lihat data/foto-baru.jpg sebelum dipakai', cut.map((number) => `- ${number} ${items[number].name}`));
}
