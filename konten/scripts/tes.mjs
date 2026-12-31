import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bodyAt, chatTiming, CODE, cowokCewekLayout, cowokCewekTiming, gachaStep, inSafe, itemBox, NOTE, PAGE, pageLayout, priceText, SAFE, SAFE_SLIDE, scentLayout, tagBoxes, wrap } from '../src/layout.js';
import { readLinks, rupiah } from './barang-baru.mjs';
import { shapeOf } from './photos.mjs';
import { captionText, checkRequest, checkSpec, fillSlots, gachaPool, numbersOf, productCode } from './rules.mjs';
import { isoDate, parseCsv, parseNumbers, table } from './sheet.mjs';

const contoh = JSON.parse(readFileSync(new URL('../src/contoh.json', import.meta.url), 'utf8'));
const item = (kind, category = 'Her') => ({ name: 'x', kind, category, ratio: 1, price: 150_000 });
const items = {
  1: item('Atasan'), 2: item('Atasan'), 3: item('Atasan'), 4: item('Bawahan'), 5: item('Bawahan'), 6: item('Bawahan'),
  7: item('Sepatu'), 8: item('Sepatu'), 9: item('Sepatu'), 10: item('Tas'), 11: item('Tas'), 12: item('Tas'),
  13: item('Atasan', 'His'), 30: item('Aksesori', 'His'), 36: item('Atasan'), 71: item('Bawahan'), 72: item('Sepatu'), 73: item('Tas'), 74: item('Atasan'),
  19: item('Lainnya'), 24: item('Sepatu', 'His'), 25: item('Tas', 'His'), 27: item('Aksesori'), 28: item('Lainnya'), 31: item('Atasan', 'His'), 32: item('Bawahan', 'His'), 33: item('Sepatu', 'His'),
  34: item('Aksesori', 'His'), 42: item('Lainnya'), 44: item('Lainnya'), 48: { ...item('Aksesori', 'His'), name: 'Brown Baseball Cap' }, 49: item('Lainnya', 'His'),
  15: item('Lainnya', 'Both'), 17: item('Atasan'), 41: item('Lainnya'), 45: item('Tas'), 69: item('Sepatu'),
  58: item('Sepatu', 'His'), 59: item('Atasan', 'His'), 61: item('Bawahan', 'His'),
};
const base = { theme: 'dinner', palette: 'cokelat', caption: 'Pilih mana?', hashtags: ['#ootd', '#outfitideas', '#outfitcewek', '#racunshopee'] };
const chat = { ...base, ...contoh.Chat, format: 'Chat' };
const gacha = { ...base, format: 'Gacha', category: 'Her', texts: contoh.Gacha.texts, finals: [1, 4, 7, 10] };
const { palette, ...plain } = base;
const carousel = { ...plain, format: 'Carousel', layout: 'kategori', group: 'Atasan cewek', cover: 1, postTitle: 'Atasan buat dinner', title: ['a', 'b'], pages: [[1, 2, 3, 74]] };
const isiTas = { ...plain, ...contoh.IsiTas, format: 'Isi Tas' };
const dirombak = { ...plain, ...contoh.Dirombak, format: 'Dirombak' };
const cowokCewek = { ...plain, ...contoh.CowokCewek, his: 49, bag: 45, items: contoh.CowokCewek.items.map(({ n, text }) => ({ n, text })), format: 'Cowok vs cewek' };
const all = [chat, gacha, carousel, isiTas, dirombak, cowokCewek];
const request = (fields) => checkRequest({ format: 'Chat', numbers: [], unknown: [], status: 'Minta', ...fields }, items);

test('contoh yang benar lolos', () => {
  for (const spec of all) assert.deepEqual(checkSpec(spec, items), []);
});

test('harga, promo, dan nomor asing ditolak', () => {
  for (const caption of ['cuma 53rb', 'Rp 120.000 aja', 'lagi diskon', 'gratis ongkir', 'hemat 20%']) assert.match(checkSpec({ ...chat, caption }, items).join(), /harga atau promo/, caption);
  assert.deepEqual(checkSpec({ ...chat, caption: 'jam 7 udah siap, nomor 71' }, items), []);
  assert.match(checkSpec({ ...carousel, pages: [[1, 99]] }, items).join(), /99 tidak ada/);
});

test('carousel wajib punya judul post', () => {
  for (const postTitle of [undefined, ' ', 'a'.repeat(91), 'outfit #ootd']) assert.match(checkSpec({ ...carousel, postTitle }, items).join(), /postTitle/);
  assert.match(checkSpec({ ...carousel, postTitle: 'Outfit diskon' }, items).join(), /harga atau promo/);
});

test('carousel: isi tiap layout', () => {
  const change = (fields) => checkSpec({ ...carousel, ...fields }, items).join();
  assert.match(change({ pages: [[1, 2, 3]] }), /4 sampai 6 barang/);
  assert.match(change({ pages: [[1, 2, 3, 74], [4, 5, 6, 71], [7, 8, 9, 72]] }), /1 atau 2 halaman/);
  assert.match(change({ cover: undefined }), /cover harus/);
  assert.match(change({ title: ['Atasan manis buat', 'dinner di rumah mertua'] }), /5 kata/);
  assert.match(change({ layout: 'satu bawahan' }), /satu Bawahan dan delapan Atasan/);
  assert.match(change({ layout: 'bebas' }), /layout harus/);
  assert.match(change({ group: undefined }), /group harus/);
  assert.match(change({ pages: [[1, 2, 3, 10]] }), /#10 .* bukan Atasan cewek/);
  assert.equal(change({ pages: [[1, 2, 3, 10]], requested: [10] }), '');
  assert.match(change({ layout: 'outfit', cover: 15, pages: [[15, 1]] }), /#15 masih ada sisa/);
  assert.equal(change({ layout: 'outfit', pages: [[1, 4, 7, 10]] }), '');
});

test('parfum di carousel wajib dijelasin wanginya, dan cuma dari Catatan', () => {
  const perfume = { ...item('Lainnya', 'His'), name: 'Blue Perfume', note: 'Wangi segar aquatic: lemon, mint, dan jahe.', url: 'x' };
  const list = { ...items, 80: perfume, 81: perfume, 82: perfume, 83: perfume };
  const fresh = ['wangi segar', 'lemon, mint'];
  const change = (notes, fields = {}) => checkSpec({ ...carousel, group: 'Kado buat cowok', cover: 80, pages: [[80, 81, 82, 83]], notes: notes && { 81: fresh, 82: fresh, 83: fresh, ...notes }, ...fields }, list).join();
  assert.match(change(undefined), /#80, #81, #82, #83 parfum/);
  assert.match(change({}), /#80 parfum/);
  assert.match(change({ 80: fresh }, { pages: [[80, 81, 82, 83], [13, 31, 34, 48]] }), /^$/);
  assert.match(change({ 80: fresh }, { pages: [[80, 81, 82, 83, 13]] }), /jangan dicampur/);
  assert.equal(change({ 80: ['wangi segar', 'lemon, mint, jahe'] }), '');
  assert.match(change({ 80: ['wangi manis', 'lemon, vanila'] }), /"manis, vanila" nggak tertulis/);
  assert.match(change({ 80: ['wangi segar aquatic', 'lemon, mint, dan jahe, lemon, mint'] }), /kepanjangan/);
  assert.match(change({ 80: ['wangi segar'] }), /harus 2 teks/);
  assert.match(change({ 80: ['wangi segar', 'lemon'], 1: ['x', 'y'] }), /#1: barangnya nggak ada/);
});

test('layout parfum: satu parfum dan satu outfit per halaman', () => {
  const perfume = { ...item('Lainnya', 'His'), name: 'Blue Perfume', note: 'Wangi segar: lemon, mint.' };
  const list = { ...items, 80: perfume, 81: perfume, 35: item('Sepatu', 'His'), 60: item('Bawahan', 'His') };
  const notes = { 80: ['Wangi segar', 'lemon'], 81: ['Wangi segar', 'mint'] };
  const pages = [[80, 13, 32, 24, 34], [81, 31, 60, 35]];
  const change = (fields) => checkSpec({ ...carousel, layout: 'parfum', group: undefined, cover: 80, pages, notes, ...fields }, list).join();
  assert.equal(change({}), '');
  assert.match(change({ pages: [pages[0]], notes: { 80: notes[80] } }), /2 sampai 4 halaman/);
  assert.match(change({ pages: [pages[0], [81, 31, 60]] }), /halaman 2: isinya satu parfum/);
  assert.match(change({ pages: [pages[0], [81, 1, 60, 35]] }), /halaman 2: his dan hers/);
  assert.match(change({ notes: { 80: notes[80] } }), /#81 parfum/);
  assert.match(change({ cover: 13 }), /cover di layout parfum/);
});

// Tulisan harga paling lebar yang mungkin muncul.
const WIDEST = 1_940_000;
test('harga di slide disingkat, dan wajib ada di sheet', () => {
  assert.deepEqual([66_310, 188_000, 999_600, 1_319_000, 2_000_000, null].map(priceText), ['Rp66rb', 'Rp188rb', 'Rp1jt', 'Rp1,32jt', 'Rp2jt', null]);
  assert.match(checkSpec(carousel, { ...items, 2: { ...items[2], price: null } }).join(), /harga #2 kosong/);
  assert.deepEqual(checkSpec(chat, Object.fromEntries(Object.entries(items).map(([number, entry]) => [number, { ...entry, price: null }]))), []);
});

test('layout parfum masuk area aman dan nomornya nggak saling nabrak', () => {
  const slide = (x, y) => [PAGE.left + x * PAGE.scale, PAGE.top + y * PAGE.scale];
  for (const top of [0.75, 0.9, 1.05]) for (const pants of [0.4, 0.5, 0.7]) for (const shoes of [0.75, 1.6, 2.3]) for (const bottle of [0.35, 0.56, 1]) for (const extra of [0.5, 1, 1.4]) {
    const page = { 11: { kind: 'Atasan', name: 'Boxy Jacket', category: 'His', ratio: top, hem: 0.97, clean: true }, 12: { kind: 'Bawahan', ratio: pants }, 13: { kind: 'Sepatu', ratio: shoes }, 14: { kind: 'Lainnya', name: 'Blue Perfume', ratio: bottle }, 15: { kind: 'Tas', ratio: extra } };
    const boxes = scentLayout([14, 11, 12, 13, 15], page).placed.map(({ number, x, y, w, h, label, stack }) => ({ number, item: [x - w / 2, y - h / 2, x + w / 2, y + h / 2], labels: tagBoxes({ number: number + 100, label, stack }, WIDEST) }));
    for (const { number, item: thing, labels } of boxes) for (const box of [thing, ...labels]) {
      const [[left, topEdge], [right, bottom]] = [slide(box[0], box[1]), slide(box[2], box[3])];
      assert.ok(inSafe({ left, top: topEdge, right, bottom }, SAFE_SLIDE), `${number} keluar`);
      assert.ok(box[1] > 215, `${number} kena tulisan wanginya`);
    }
    for (const a of boxes) for (const b of boxes) if (a !== b) for (const box of [b.item, ...b.labels]) for (const label of a.labels) assert.ok(label[2] <= box[0] || box[2] <= label[0] || label[3] <= box[1] || box[3] <= label[1], `nomor ${a.number} nabrak ${b.number}`);
  }
});

test('budget cuma di judul carousel, sekali seminggu, dan harganya beneran di bawahnya', () => {
  const priced = Object.fromEntries(Object.entries(items).map(([number, entry]) => [number, { ...entry, price: 90_000 }]));
  const budget = { ...carousel, folder: '2027-01-05-carousel-x', title: ['Atasan cewek', 'under 100k'], postTitle: 'Atasan cewek under 100k' };
  assert.deepEqual(checkSpec(budget, priced), []);
  assert.match(checkSpec(budget, { ...priced, 2: { ...priced[2], price: 91_000 } }).join(), /harga #2 kurang dari 10%/);
  assert.match(checkSpec(budget, { ...priced, 3: { ...priced[3], price: null } }).join(), /harga #3/);
  assert.match(checkSpec({ ...budget, postTitle: 'Atasan cewek' }, priced).join(), /harus sama/);
  assert.deepEqual(checkSpec({ ...budget, caption: 'Rekomendasi atasan cewek under 100k' }, priced), []);
  assert.match(checkSpec({ ...budget, caption: 'Rekomendasi atasan cewek under 50k' }, priced).join(), /budget di caption/);
  assert.match(checkSpec({ ...carousel, caption: 'Rekomendasi atasan cewek under 100k' }, priced).join(), /budget di caption/);
  assert.match(checkSpec({ ...chat, caption: 'semuanya under 100k' }, priced).join(), /harga atau promo/);
  const cheap = ['#atasanmurah', ...base.hashtags.slice(1)];
  assert.deepEqual(checkSpec({ ...budget, hashtags: cheap }, priced), []);
  assert.match(checkSpec({ ...carousel, hashtags: cheap }, priced).join(), /hashtag "murah"/);
  assert.match(checkSpec({ ...budget, title: ['Atasan 90rb', 'under 100k'] }, priced).join(), /harga atau promo/);
  const old = (folder) => [{ folder, format: 'Carousel', group: 'Tas cewek', theme: 'tas', postTitle: 'Tas under 200k', title: ['Tas', 'x'], pages: [[10, 11, 12, 73]] }];
  assert.match(checkSpec(budget, priced, old('2026-12-30-carousel-tas')).join(), /sekali seminggu/);
  assert.deepEqual(checkSpec(budget, priced, old('2026-12-29-carousel-tas')), []);
});

test('barang, tema, dan stok: jaraknya dicek dari konten lama', () => {
  const now = { ...carousel, folder: '2027-01-05-carousel-x' };
  const old = (folder, fields = {}) => [{ ...carousel, title: ['lain', 'x'], theme: 'lain', pages: [[3, 5, 6, 7]], ...fields, folder }];
  assert.match(checkSpec(now, items, old('2027-01-03-carousel-y')).join(), /#3 baru muncul/);
  assert.deepEqual(checkSpec({ ...now, requested: [3] }, items, old('2027-01-03-carousel-y')), []);
  assert.deepEqual(checkSpec(now, items, old('2027-01-02-carousel-y')), []);
  assert.deepEqual(checkSpec(now, items, old('contoh-y')), []);
  assert.match(checkSpec(now, items, old('2026-12-30-carousel-y', { theme: 'Dinner' })).join(), /udah dipakai minggu ini/);
  assert.match(checkSpec(now, { ...items, 2: { ...items[2], note: 'STOK HABIS pas dicek' } }).join(), /#2 stoknya habis/);
});

test('chat: barang kelihatan dari awal dan nggak lebih dari 20 detik', () => {
  const [photo, text, ...rest] = chat.messages;
  assert.match(checkSpec({ ...chat, messages: [text, rest[0], photo, ...rest.slice(1)] }, items).join(), /harus foto/);
  assert.match(checkSpec({ ...chat, messages: [photo, { from: 'his', photos: [71] }, ...rest] }, items).join(), /harus teks/);
  const long = Array.from({ length: 8 }, (_, i) => ({ from: i % 2 ? 'her' : 'his', text: 'ini obrolan yang agak panjang' }));
  assert.match(checkSpec({ ...chat, messages: [...chat.messages, ...long] }, items).join(), /harus 12 sampai 20/);
});

test('cowok vs cewek: pemilik barang, jumlah, dan teksnya', () => {
  const change = (fields) => checkSpec({ ...cowokCewek, ...fields }, items).join();
  assert.match(change({ his: 44 }), /his harus satu nomor/);
  assert.match(change({ bag: 25 }), /bag harus nomor Tas dengan kategori Her/);
  assert.match(change({ items: cowokCewek.items.slice(0, 4) }), /5 sampai 7/);
  assert.match(change({ items: cowokCewek.items.map((entry) => (entry.n === 44 ? { ...entry, n: 24 } : entry)) }), /#24/);
  assert.match(change({ items: cowokCewek.items.map((entry) => (entry.n === 44 ? { ...entry, n: 28 } : entry)) }), /#28 masih ada sisa/);
  assert.match(change({ who: ['Yang bawain siapa?', 'isinya udah 5 barang'] }), /barangnya ada 7/);
  assert.match(change({ tag: '' }), /tag harus diisi/);
});

test('barang olahraga cuma boleh di situasi olahraga', () => {
  const sporty = { ...items, 19: { ...items[19], name: 'Soft Flask', note: 'Botol minum lipat buat lari.' }, 28: { ...items[28], name: 'Watch Fit', note: '100+ mode olahraga' } };
  const tell = (text, n = 19) => checkSpec({ ...cowokCewek, theme: 'nginep', title: ['Cowok vs cewek', 'kalau nginepnya semalam'], items: [{ n, text }, ...cowokCewek.items.filter((entry) => entry.n !== 19 && entry.n !== n)] }, sporty).join();
  assert.match(tell('kalau tengah malam haus'), /#19 Soft Flask itu barang olahraga/);
  assert.doesNotMatch(tell('kalau paginya diajak lari'), /olahraga/);
  assert.doesNotMatch(tell('biar nggak telat', 28), /olahraga/);
});

test('Kode Produk dirapiin, yang salah ditolak', () => {
  assert.equal(productCode('abc def-ghi '), 'ABC-DEF-GHI');
  assert.equal(productCode('ABCDEFGHI'), 'ABC-DEF-GHI');
  for (const wrong of ['', 'ABC-DEF', 'https://s.shopee.co.id/x']) assert.equal(productCode(wrong), null);
});

test('judul yang sama persis dengan konten lama ditolak', () => {
  assert.match(checkSpec(chat, items, [{ title: chat.title }]).join(), /sama persis/);
  assert.match(checkSpec(gacha, items, [{ texts: gacha.texts }]).join(), /sama persis/);
});

test('gacha butuh satu barang per jenis dari kategori yang sama', () => {
  assert.match(checkSpec({ ...gacha, finals: [1, 2, 7, 10] }, items).join(), /satu Atasan/);
  assert.match(checkSpec({ ...gacha, finals: [13, 4, 7, 10] }, items).join(), /satu Atasan/);
  assert.ok(!gachaPool(items, 'Her', 'Atasan').includes(36));
});

test('caption pendek, tanpa link, dan ada cara belinya', () => {
  for (const spec of all) {
    const [line, gap, tags, ...rest] = captionText(spec).split('\n');
    assert.equal(line, `Pilih mana? ${spec.format === 'Carousel' ? 'Cara belinya ada di slide terakhir.' : 'Nomor barangnya ada di akhir video.'}`);
    assert.deepEqual([gap, tags, ...rest], ['', base.hashtags.join(' '), '']);
  }
  assert.match(captionText({ ...carousel, caption: 'Rekomendasi atasan cewek ' }), /^Rekomendasi atasan cewek\. Cara belinya/);
  for (const caption of ['cek https://s.shopee.co.id/x', 'ada di hisnherfinds.vercel.app', 'link di bio ya', 'a'.repeat(91)]) assert.match(checkSpec({ ...chat, caption }, items).join(), /caption/, caption);
  assert.deepEqual(checkSpec({ ...chat, caption: 'Kemeja dia hilang satu-satu. Kamu pelakunya?' }, items), []);
  for (const hashtags of [base.hashtags.slice(1), [...base.hashtags, '#a', '#b']]) assert.match(checkSpec({ ...chat, hashtags }, items).join(), /4 atau 5/);
});

test('isi tas: pemilik, barang, dan kejutan di akhir', () => {
  const change = (fields) => checkSpec({ ...isiTas, ...fields }, items).join();
  assert.match(change({ owner: 'her' }), /bag harus nomor Tas dengan kategori Her/);
  assert.match(change({ items: isiTas.items.slice(0, 4) }), /barang terakhir/);
  assert.match(change({ items: isiTas.items.map((entry) => (entry.n === 19 ? { ...entry, n: 28 } : entry)) }), /#28/);
  assert.match(change({ items: isiTas.items.map((entry) => ({ ...entry, of: 'his' })) }), /sesuai kategorinya/);
  assert.match(change({ answer: ['Ternyata ini semua punyanya cowokku', 'x'] }), /kepanjangan/);
  assert.match(change({ punch: ['Lagi diskon', 'x'] }), /harga atau promo/);
  const history = [{ format: 'Isi Tas', title: isiTas.title, answer: ['Punya aku.', 'x'], punch: ['a', 'b'] }];
  assert.deepEqual(checkSpec(isiTas, items, history), []);
  assert.match(checkSpec(isiTas, items, [isiTas]).join(), /jawabannya sama persis/);
});

test('dirombak: tiap tempat diisi barang yang pas', () => {
  const change = (fields) => checkSpec({ ...dirombak, ...fields }, items).join();
  assert.match(change({ after: { ...dirombak.after, Sepatu: 33 } }), /after\.Sepatu/);
  assert.match(change({ before: { ...dirombak.before, Topi: undefined } }), /before\.Topi/);
  assert.match(change({ after: { ...dirombak.after, Atasan: 1 } }), /after\.Atasan/);
  assert.match(change({ lines: { ...dirombak.lines, wait: '' } }), /lines\.wait/);
  assert.match(change({ lines: { ...dirombak.lines, Topi: 'topinya buat besok aja ya soalnya ini kondangan' } }), /lines\.Topi kepanjangan/);
});

test('format harian: satu Carousel dan satu video, videonya gantian', () => {
  const formats = (...args) => fillSlots(...args).map(({ format }) => format);
  const history = [{ format: 'Chat', date: '2026-12-29' }, { format: 'Gacha', date: '2026-12-28' }];
  for (let day = 0; day < 6; day++) {
    const date = `2027-01-0${day + 1}`;
    assert.deepEqual(formats(history), ['Carousel', day % 2 ? 'Chat' : 'Cowok vs cewek']);
    history.push(...formats(history).map((format) => ({ format, date })));
  }
  assert.deepEqual(formats([], ['Isi Tas']), ['Carousel']);
  assert.deepEqual(formats([], ['Carousel']), ['Chat']);
  assert.deepEqual(formats([], ['Isi Tas', 'Chat']), []);
});

test('rencana dipakai sebelum pilihan sendiri, dan kalah sama permintaan', () => {
  const plans = [{ row: 50, format: 'Chat' }, { row: 51, format: 'Carousel' }];
  assert.deepEqual(fillSlots([], [], plans).map(({ row }) => row), [51, 50]);
  assert.deepEqual(fillSlots([], ['Cowok vs cewek'], plans).map(({ row }) => row), [51]);
  assert.deepEqual(fillSlots([], [], plans.slice(1)), [plans[1], { format: 'Chat' }]);
});

test('permintaan di sheet', () => {
  assert.deepEqual(request({ numbers: [71, 72] }), []);
  assert.deepEqual(request({}), []);
  assert.match(request({ numbers: [71, 99] }).join(), /99 nggak ada/);
  assert.match(request({ unknown: ['tas'] }).join(), /bukan nomor/);
  assert.match(request({ format: '' }).join(), /belum diisi/);
  assert.match(request({ numbers: [71] }).join(), /2 sampai 6/);
  assert.deepEqual(request({ format: 'Gacha', numbers: [1, 10] }), []);
  assert.match(request({ format: 'Gacha', numbers: [1, 2] }).join(), /paling banyak satu atasan/);
  assert.deepEqual(request({ format: 'Isi Tas', numbers: [25, 42, 49] }), []);
  assert.match(request({ format: 'Isi Tas', numbers: [25, 28] }).join(), /28 nggak cocok/);
  assert.match(request({ format: 'Isi Tas', numbers: [25, 73] }).join(), /satu tas/);
  assert.deepEqual(request({ format: 'Dirombak', numbers: [31, 59, 48] }), []);
  assert.match(request({ format: 'Dirombak', numbers: [31, 74] }).join(), /74 nggak bisa/);
  assert.match(request({ format: 'Dirombak', numbers: [13, 31, 59] }).join(), /paling banyak 2 atasan/);
});

test('waktu chat urut, tidak tumpang tindih, dan berakhir setelah ajakan', () => {
  const { placed, typing, cta, duration } = chatTiming(chat);
  const times = placed.slice(1).map(({ at }) => at);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  for (const [from, to] of typing) assert.ok(from < to && to <= duration);
  assert.ok(cta > placed.at(-1).at && duration > cta);
});

test('teks dipecah seimbang dan semua barang gacha kebagian tampil', () => {
  assert.deepEqual(wrap('jadi, tapi aku gak punya baju'), ['jadi, tapi aku', 'gak punya baju']);
  assert.deepEqual(wrap('satu\ndua'), ['satu', 'dua']);
  for (let length = 3; length <= 12; length++) for (let seed = 0; seed < 5; seed++) {
    assert.equal(new Set(Array.from({ length }, (_, turn) => (turn * gachaStep(length, seed)) % length)).size, length);
  }
});

test('halaman carousel: outfit kalau cocok, selain itu kotak', () => {
  assert.equal(pageLayout([1, 4, 7, 10], items).kind, 'outfit');
  assert.equal(pageLayout([1, 2, 4], items).kind, 'grid');
  assert.equal(pageLayout([1, 4, 7, 10], items, { grid: true }).kind, 'grid');
  assert.equal(numbersOf(carousel).length, 4);
});

test('ukuran barang yang dipasangin ngikutin badan orang', () => {
  const { Atasan, Bawahan } = bodyAt(0);
  const length = (item) => itemBox({ kind: 'Atasan', category: 'Her', ...item }, Atasan).height * item.hem;
  const jacket = { name: 'Lucky Jacket', ratio: 1.07, hem: 0.89 };
  const tank = { name: 'Sport Top', ratio: 0.64, hem: 0.98 };
  assert.ok(length(jacket) > length(tank) * 1.2, 'badan jaket lebih panjang dari tanktop');
  assert.ok(Math.abs(length(jacket) - length({ ...jacket, hem: 0.98 })) < 1, 'lengan yang ngegantung nggak bikin jaket mengecil');

  const pants = itemBox({ kind: 'Bawahan', ratio: 0.53, waist: 0.71 }, Bawahan);
  const skirt = itemBox({ kind: 'Bawahan', ratio: 0.99, waist: 0.68 }, Bawahan);
  assert.ok(pants.height > length(jacket) * 1.4, 'celana panjang lebih panjang dari jaket');
  assert.ok(skirt.height < pants.height * 0.55, 'rok pendek nggak sepanjang celana');
  assert.ok(Math.abs(pants.y - pants.height / 2 - (skirt.y - skirt.height / 2)) < 1, 'pinggangnya di tempat yang sama');
  // Ujung baju selalu jatuh di bawah pinggang celana, jadi nggak ada celah.
  for (const item of [jacket, tank]) {
    const top = itemBox({ kind: 'Atasan', ...item }, Atasan);
    assert.ok(top.y - top.height / 2 + top.height * item.hem > pants.y - pants.height / 2 + 20);
  }

  const page = { 1: { kind: 'Atasan', ...jacket }, 2: { kind: 'Lainnya', name: 'Powerbank', ratio: 1.4 }, 3: { kind: 'Tas', name: 'Tote', ratio: 0.9 }, 4: { kind: 'Lainnya', name: 'Tumbler', ratio: 0.3 } };
  const [first, ...rest] = pageLayout([1, 2, 3, 4], page).placed;
  for (const { number, w, h } of rest) assert.ok(Math.sqrt(w * h) < Math.sqrt(first.w * first.h), `${page[number].name} nggak lebih besar dari jaket`);
});

test('tali, belahan, dan pinggang miring nggak bikin ukurannya meleset', async () => {
  const photo = (d) => Buffer.from(`<svg width="400" height="400"><path d="${d}"/></svg>`);
  const { Atasan, Bawahan } = bodyAt(0);
  const near = (value, want, text) => assert.ok(Math.abs(value - want) < 0.03, `${text}: ${value}`);

  // Celana pendek dengan tali di atas pinggangnya.
  const shorts = await shapeOf(photo('M195,0h10v28h-10z M90,28h220L390,400H220L200,250L180,400H10z'), 'Bawahan');
  near(shorts.waist, 0.56, 'pinggang');
  assert.ok(itemBox({ kind: 'Bawahan', ratio: 1, ...shorts }, Bawahan).height < 70 * Bawahan.cm, 'celana pendek nggak sepanjang celana panjang');

  // Blouse dengan tali pinggang yang ngegantung sampai bawah.
  const belted = await shapeOf(photo('M20,0H380V270H20z M150,270h90V400h-90z'), 'Atasan');
  near(belted.hem, 0.67, 'ujung baju bertali');
  near((itemBox({ kind: 'Atasan', name: 'Strap Blouse', ratio: 0.6, ...belted }, Atasan).height * belted.hem) / Atasan.cm, 62, 'badan baju bertali');

  // Jaket dengan belahan depan, dan baju miring yang ujungnya nggak jelas.
  near((await shapeOf(photo('M40,0H360V390H215L200,300L185,390H40z'), 'Atasan')).hem, 0.97, 'ujung jaket berbelahan');
  assert.equal((await shapeOf(photo('M20,0H380V160L30,400H20z'), 'Atasan')).clean, false);

  const outfit = { 1: { kind: 'Atasan', ratio: 1, hem: 0.98 }, 2: { kind: 'Bawahan', ratio: 1.44, waist: 0.51 }, 3: { kind: 'Sepatu', ratio: 1.5 }, 4: { kind: 'Aksesori', ratio: 1 }, 5: { kind: 'Aksesori', ratio: 1 } };
  const labels = pageLayout([1, 2, 3, 4, 5], outfit).placed.map(({ label }) => label);
  for (const [i, a] of labels.entries()) for (const b of labels.slice(i + 1)) assert.ok(Math.abs(a[0] - b[0]) > 110 || Math.abs(a[1] - b[1]) > 45, 'nomor di outfit nggak saling nabrak');

  const page = { 1: { kind: 'Tas', name: 'Tote', ratio: 1 }, 2: { kind: 'Lainnya', name: 'Body Wash', ratio: 1 }, 3: { kind: 'Lainnya', name: 'Roll On Deodorant', ratio: 1 }, 4: { kind: 'Lainnya', name: 'Soft Flask', ratio: 1 } };
  const [bag, wash, deodorant, flask] = pageLayout([1, 2, 3, 4], page).placed;
  assert.ok(wash.w < bag.w * 0.85 && flask.w < bag.w * 0.85 && deodorant.w < wash.w, 'sabun dan botol lebih kecil dari tas');
});

test('semua barang dan nomor di carousel masuk area aman TikTok', () => {
  const onSlide = ([left, top, right, bottom]) => ({ left: PAGE.left + left * PAGE.scale, top: PAGE.top + top * PAGE.scale, right: PAGE.left + right * PAGE.scale, bottom: PAGE.top + bottom * PAGE.scale });
  // Rasio dibikin ekstrem juga, supaya barang yang panjang atau lebar banget tetap aman.
  const kinds = [['Atasan', 'Bawahan', 'Sepatu', 'Tas', 'Aksesori', 'Aksesori'], ['Dress', 'Sepatu', 'Tas', 'Aksesori', 'Lainnya'], ['Bawahan', ...Array(8).fill('Atasan')], ...Array.from({ length: 8 }, (_, i) => Array(i + 2).fill('Aksesori'))];
  for (const ratio of [0.2, 0.6, 1, 1.6, 4]) for (const list of kinds) {
    const page = Object.fromEntries(list.map((kind, i) => [i + 10, { kind, ratio }]));
    const { placed } = pageLayout(Object.keys(page).map(Number), page);
    for (const { number, x, y, w, h, label, stack } of placed) {
      assert.ok(inSafe(onSlide([x - w / 2, y - h / 2, x + w / 2, y + h / 2]), SAFE_SLIDE), `${page[number].kind} rasio ${ratio} keluar`);
      for (const box of tagBoxes({ number: number + 100, label, stack }, WIDEST)) assert.ok(inSafe(onSlide(box), SAFE_SLIDE), `nomor atau harga ${page[number].kind} rasio ${ratio} keluar`);
    }
    const tags = placed.map(({ number, label, stack }) => tagBoxes({ number: number + 100, label, stack }, WIDEST));
    for (const [i, a] of tags.entries()) for (const b of tags.slice(i + 1)) for (const one of a) for (const two of b) assert.ok(one[2] <= two[0] || two[2] <= one[0] || one[3] <= two[1] || two[3] <= one[1], `harga saling nabrak, ${list.join(' ')} rasio ${ratio}`);
  }
});

test('kode produk masuk area aman dan nggak nabrak barang lain', () => {
  const slide = (x, y) => [PAGE.left + x * PAGE.scale, PAGE.top + y * PAGE.scale];
  for (const ratio of [0.2, 0.6, 1, 1.6, 4]) for (let count = 4; count <= 6; count++) {
    const page = Object.fromEntries(Array.from({ length: count }, (_, i) => [i + 1, { kind: i ? 'Aksesori' : 'Atasan', name: i % 2 ? 'watch' : 'x', ratio }]));
    const { placed } = pageLayout(Object.keys(page).map(Number), page, { grid: true, codes: true });
    const boxes = placed.map(({ x, y, w, h, label }) => ({ item: [x - w / 2, y - h / 2, x + w / 2, y + h / 2], code: [label[0] - CODE.width / 2, label[1] + 28, label[0] + CODE.width / 2, label[1] + 28 + CODE.height] }));
    for (const { item, code } of boxes) for (const box of [item, code]) {
      const [[left, top], [right, bottom]] = [slide(box[0], box[1]), slide(box[2], box[3])];
      assert.ok(inSafe({ left, top, right, bottom }, SAFE_SLIDE), `${count} barang rasio ${ratio} keluar`);
    }
    for (const [i, a] of boxes.entries()) for (const [j, b] of boxes.entries()) if (i !== j) assert.ok(a.code[2] <= b.item[0] || b.item[2] <= a.code[0] || a.code[3] <= b.item[1] || b.item[3] <= a.code[1], 'kode nabrak barang');
  }
});

test('penjelasan wangi masuk area aman dan nggak nabrak, dengan atau tanpa kode', () => {
  for (const codes of [false, true]) for (const ratio of [0.2, 0.6, 1, 1.6, 4]) for (let count = 4; count <= 6; count++) for (let explained = 1; explained <= count; explained++) {
    const page = Object.fromEntries(Array.from({ length: count }, (_, i) => [i + 1, { kind: i < explained ? 'Lainnya' : 'Atasan', name: 'x', ratio }]));
    const notes = Object.fromEntries(Array.from({ length: explained }, (_, i) => [i + 1, ['a', 'b']]));
    const boxes = pageLayout(Object.keys(page).map(Number), page, { grid: true, codes, notes }).placed.map(({ number, x, y, w, h, label }) => {
      const half = notes[number] ? NOTE.width / 2 : codes ? CODE.width / 2 : 48;
      const bottom = label[1] + 28 + (notes[number] ? NOTE.gap : 0) + (codes ? CODE.height : 0);
      return { item: [x - w / 2, y - h / 2, x + w / 2, y + h / 2], text: [label[0] - half, label[1] - 22, label[0] + half, bottom] };
    });
    for (const { item: thing, text } of boxes) for (const [left, top, right, bottom] of [thing, text]) {
      const area = { left: PAGE.left + left * PAGE.scale, top: PAGE.top + top * PAGE.scale, right: PAGE.left + right * PAGE.scale, bottom: PAGE.top + bottom * PAGE.scale };
      assert.ok(inSafe(area, SAFE_SLIDE), `${count} barang, ${explained} penjelasan, rasio ${ratio} keluar`);
    }
    for (const [i, a] of boxes.entries()) for (const [j, b] of boxes.entries()) if (i !== j) for (const box of [b.item, b.text]) {
      assert.ok(a.text[2] <= box[0] || box[2] <= a.text[0] || a.text[3] <= box[1] || box[3] <= a.text[1], 'penjelasan nabrak barang lain');
    }
  }
});

test('satu bawahan dengan delapan atasan disusun mengelilingi bawahannya', () => {
  const page = Object.fromEntries(['Atasan', 'Bawahan', ...Array(7).fill('Atasan')].map((kind, i) => [i + 1, { kind, name: 'x', ratio: kind === 'Bawahan' ? 0.52 : 0.95 }]));
  const { kind, placed } = pageLayout([1, 2, 3, 4, 5, 6, 7, 8, 9], page);
  assert.equal(kind, 'around');
  assert.equal(placed[0].number, 2);
  const boxes = placed.map(({ x, y, w, h, label }) => [x - w / 2, y - h / 2, x + w / 2, label[1] + 20]);
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], 'barangnya nggak saling nabrak');
});

test('cowok vs cewek: urutannya jalan dan semua tempat masuk area aman', () => {
  for (const count of [5, 6, 7]) {
    const { itemAt, who, him, cta, duration } = cowokCewekTiming(count);
    const times = [...itemAt, who, him, cta, duration];
    assert.deepEqual(times, [...times].sort((a, b) => a - b));
    assert.ok(duration / 30 > 11 && duration / 30 < 18);
  }
  const { cell, hisBox, bagBox, his, bag, list, grid } = cowokCewekLayout(7);
  // Nomornya nempel di bawah barang, 14 px dari ujungnya.
  const check = (item, box, { x, y, size }, tag = 34) => {
    const { width, height } = itemBox(item, box);
    const bottom = y + (height * size) / 2 + 14 + tag;
    assert.ok(inSafe({ left: x - (width * size) / 2, right: x + (width * size) / 2, top: y - (height * size) / 2, bottom }), `${item.kind} rasio ${item.ratio} keluar di ${x}, ${y}`);
  };
  for (const ratio of [0.24, 0.6, 1, 1.7]) {
    for (const spot of [...list, ...grid.slice(1, 8)]) check({ kind: 'Atasan', ratio }, cell, spot);
    for (const spot of [...Object.values(his), grid[0]]) check({ kind: 'Lainnya', ratio }, hisBox, spot, spot === his.start ? 43 : 34);
  }
  for (const ratio of [0.7, 1]) for (const spot of [...Object.values(bag), grid[8]]) check({ kind: 'Tas', ratio }, bagBox, spot, 43);
});

test('file link dari Shopee: harga, komisi, dan cuma link affiliate yang diambil', () => {
  for (const [text, want] of [['Rp89.000', 89000], ['89,000.00', 89000], ['89000', 89000], ['Rp89.000 - Rp120.000', 89000], ['', null]]) assert.equal(rupiah(text), want, text);
  const csv = '\uFEFFItem Id,Item Name,Price,Commission Rate,Product Link,Offer Link\n1,"Tas ""A"", hitam",Rp89.000,9.5%,https://shopee.co.id/x-i.1.2,https://s.shopee.co.id/abc\n2,Tas B,120000,8%,https://shopee.co.id/y-i.1.3,\n';
  assert.deepEqual(readLinks(csv), [
    { name: 'Tas "A", hitam', price: 89000, commission: '9,5', url: 'https://s.shopee.co.id/abc' },
    { name: 'Tas B', price: 120000, commission: '8', url: null },
  ]);
  assert.deepEqual(readLinks('Trackable Link\nhttps://s.shopee.co.id/abc'), [{ name: '', price: null, commission: null, url: 'https://s.shopee.co.id/abc' }]);
});

test('baca CSV, tanggal, dan nomor', () => {
  assert.deepEqual(parseCsv('a,"b, ""c"""\n1,2'), [['a', 'b, "c"'], ['1', '2']]);
  assert.throws(() => table('A,B\n1,2', ['A', 'C'], 'Konten'), /Kolom C/);
  assert.equal(isoDate('3 Dec 2026'), '2026-12-03');
  assert.equal(isoDate(''), null);
  assert.deepEqual(parseNumbers('71, #72 dan 73 73'), { numbers: [71, 72, 73], unknown: [] });
  assert.deepEqual(parseNumbers('71 tas'), { numbers: [71], unknown: ['tas'] });
});
