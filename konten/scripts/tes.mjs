import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bodyAt, chatTiming, gachaStep, inSafe, itemBox, PAGE, pageLayout, SAFE_SLIDE, wrap } from '../src/layout.js';
import { shapeOf } from './photos.mjs';
import { captionText, checkRequest, checkSpec, gachaPool, numbersOf, pickFormats } from './rules.mjs';
import { isoDate, parseCsv, parseNumbers, table } from './sheet.mjs';

const contoh = JSON.parse(readFileSync(new URL('../src/contoh.json', import.meta.url), 'utf8'));
const item = (kind, category = 'Her') => ({ name: 'x', kind, category, ratio: 1 });
const items = {
  1: item('Atasan'), 2: item('Atasan'), 3: item('Atasan'), 4: item('Bawahan'), 5: item('Bawahan'), 6: item('Bawahan'),
  7: item('Sepatu'), 8: item('Sepatu'), 9: item('Sepatu'), 10: item('Tas'), 11: item('Tas'), 12: item('Tas'),
  13: item('Atasan', 'His'), 30: item('Aksesori', 'His'), 36: item('Atasan'), 71: item('Bawahan'), 72: item('Sepatu'), 73: item('Tas'), 74: item('Atasan'),
  19: item('Lainnya'), 24: item('Sepatu', 'His'), 25: item('Tas', 'His'), 27: item('Aksesori'), 28: item('Lainnya'), 31: item('Atasan', 'His'), 32: item('Bawahan', 'His'), 33: item('Sepatu', 'His'),
  34: item('Aksesori', 'His'), 42: item('Lainnya'), 44: item('Lainnya'), 48: { ...item('Aksesori', 'His'), name: 'Brown Baseball Cap' }, 49: item('Lainnya', 'His'),
  58: item('Sepatu', 'His'), 59: item('Atasan', 'His'), 61: item('Bawahan', 'His'),
};
const base = { theme: 'dinner', palette: 'cokelat', caption: 'Pilih mana?', hashtags: ['#ootd', '#shopeefinds'] };
const chat = { ...base, ...contoh.Chat, format: 'Chat' };
const gacha = { ...base, format: 'Gacha', category: 'Her', texts: contoh.Gacha.texts, finals: [1, 4, 7, 10] };
const carousel = { ...base, format: 'Carousel', postTitle: 'Outfit dinner dadakan', title: ['a', 'b'], pages: [[1, 4, 7, 10]] };
const { palette, ...plain } = base;
const isiTas = { ...plain, ...contoh.IsiTas, format: 'Isi Tas' };
const dirombak = { ...plain, ...contoh.Dirombak, format: 'Dirombak' };
const all = [chat, gacha, carousel, isiTas, dirombak];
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

test('judul yang sama persis dengan konten lama ditolak', () => {
  assert.match(checkSpec(chat, items, [{ title: chat.title }]).join(), /sama persis/);
  assert.match(checkSpec(gacha, items, [{ texts: gacha.texts }]).join(), /sama persis/);
});

test('gacha butuh satu barang per jenis dari kategori yang sama', () => {
  assert.match(checkSpec({ ...gacha, finals: [1, 2, 7, 10] }, items).join(), /satu Atasan/);
  assert.match(checkSpec({ ...gacha, finals: [13, 4, 7, 10] }, items).join(), /satu Atasan/);
  assert.ok(!gachaPool(items, 'Her', 'Atasan').includes(36));
});

test('caption punya link tiap barang dan alamat web', () => {
  const linked = Object.fromEntries(Object.entries(items).map(([number, entry]) => [number, { ...entry, url: `https://s.shopee.co.id/${number}` }]));
  for (const spec of all) {
    const lines = captionText(spec, linked).split('\n');
    for (const number of numbersOf(spec)) assert.ok(lines.includes(`${number} ${linked[number].name}: https://s.shopee.co.id/${number}`));
    assert.equal(lines.filter((line) => line.includes('s.shopee.co.id')).length, numbersOf(spec).length);
    assert.match(lines.join(), /hisnherfinds\.vercel\.app/);
  }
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

test('format harian: Carousel tiap hari, selingan sesuai jaraknya, Chat dan Gacha seimbang', () => {
  const history = [{ format: 'Chat', date: '2026-12-25' }, { format: 'Gacha', date: '2026-12-25' }, { format: 'Carousel', date: '2026-12-25' }];
  for (let day = 0; day < 28; day++) {
    const today = new Date(Date.UTC(2026, 11, 26 + day)).toISOString().slice(0, 10);
    const formats = pickFormats(history, today);
    assert.equal(formats.length, 3);
    assert.equal(formats.at(-1), 'Carousel');
    assert.ok(formats.filter((format) => ['Isi Tas', 'Dirombak'].includes(format)).length <= 1);
    history.push(...formats.map((format) => ({ format, date: today })));
  }
  const dates = (format) => history.filter((entry) => entry.format === format).map(({ date }) => Date.parse(date) / 864e5);
  const gaps = (format) => dates(format).slice(1).map((date, i) => date - dates(format)[i]);
  assert.ok(Math.min(...gaps('Isi Tas')) >= 3 && Math.min(...gaps('Dirombak')) >= 7);
  assert.ok(dates('Isi Tas').length >= 7 && dates('Dirombak').length >= 3);
  assert.ok(Math.abs(dates('Chat').length - dates('Gacha').length) <= 2);
  assert.deepEqual(pickFormats([], '2026-12-26', ['Dirombak', 'Chat', 'Carousel']), []);
  assert.deepEqual(pickFormats([], '2026-12-26', ['Isi Tas']), ['Chat', 'Carousel']);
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
  const kinds = [['Atasan', 'Bawahan', 'Sepatu', 'Tas', 'Aksesori', 'Aksesori'], ['Dress', 'Sepatu', 'Tas', 'Aksesori', 'Lainnya'], ...Array.from({ length: 8 }, (_, i) => Array(i + 2).fill('Aksesori'))];
  for (const ratio of [0.2, 0.6, 1, 1.6, 4]) for (const list of kinds) {
    const page = Object.fromEntries(list.map((kind, i) => [i + 10, { kind, ratio }]));
    for (const { number, x, y, w, h, label } of pageLayout(Object.keys(page).map(Number), page).placed) {
      assert.ok(inSafe(onSlide([x - w / 2, y - h / 2, x + w / 2, y + h / 2]), SAFE_SLIDE), `${page[number].kind} rasio ${ratio} keluar`);
      assert.ok(inSafe(onSlide([label[0] - 48, label[1] - 22, label[0] + 48, label[1] + 22]), SAFE_SLIDE), `nomor ${page[number].kind} rasio ${ratio} keluar`);
    }
  }
});

test('baca CSV, tanggal, dan nomor', () => {
  assert.deepEqual(parseCsv('a,"b, ""c"""\n1,2'), [['a', 'b, "c"'], ['1', '2']]);
  assert.throws(() => table('A,B\n1,2', ['A', 'C'], 'Konten'), /Kolom C/);
  assert.equal(isoDate('3 Dec 2026'), '2026-12-03');
  assert.equal(isoDate(''), null);
  assert.deepEqual(parseNumbers('71, #72 dan 73 73'), { numbers: [71, 72, 73], unknown: [] });
  assert.deepEqual(parseNumbers('71 tas'), { numbers: [71], unknown: ['tas'] });
});
