import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chatTiming, gachaStep, pageLayout, wrap } from '../src/layout.js';
import { captionText, checkRequest, checkSpec, gachaPool, numbersOf } from './rules.mjs';
import { isoDate, parseCsv, parseNumbers, table } from './sheet.mjs';

const contoh = JSON.parse(readFileSync(new URL('../src/contoh.json', import.meta.url), 'utf8'));
const item = (kind, category = 'Her') => ({ name: 'x', kind, category, ratio: 1 });
const items = {
  1: item('Atasan'), 2: item('Atasan'), 3: item('Atasan'), 4: item('Bawahan'), 5: item('Bawahan'), 6: item('Bawahan'),
  7: item('Sepatu'), 8: item('Sepatu'), 9: item('Sepatu'), 10: item('Tas'), 11: item('Tas'), 12: item('Tas'),
  13: item('Atasan', 'His'), 30: item('Aksesori', 'His'), 36: item('Atasan'), 71: item('Bawahan'), 72: item('Sepatu'), 73: item('Tas'), 74: item('Atasan'),
};
const base = { theme: 'dinner', palette: 'cokelat', caption: 'Pilih mana?', hashtags: ['#ootd', '#shopeefinds'] };
const chat = { ...base, ...contoh.Chat, format: 'Chat' };
const gacha = { ...base, format: 'Gacha', category: 'Her', texts: contoh.Gacha.texts, finals: [1, 4, 7, 10] };
const carousel = { ...base, format: 'Carousel', postTitle: 'Outfit dinner dadakan', title: ['a', 'b'], pages: [[1, 4, 7, 10]] };
const request = (fields) => checkRequest({ format: 'Chat', numbers: [], unknown: [], status: 'Minta', ...fields }, items);

test('contoh yang benar lolos', () => {
  for (const spec of [chat, gacha, carousel]) assert.deepEqual(checkSpec(spec, items), []);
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
  for (const spec of [chat, gacha, carousel]) {
    const lines = captionText(spec, linked).split('\n');
    for (const number of numbersOf(spec)) assert.ok(lines.includes(`${number} x: https://s.shopee.co.id/${number}`));
    assert.equal(lines.filter((line) => line.includes('s.shopee.co.id')).length, numbersOf(spec).length);
    assert.match(lines.join(), /hisnherfinds\.vercel\.app/);
  }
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
  for (let count = 2; count <= 9; count++) for (const { x, y, w, h } of pageLayout(Object.keys(items).slice(0, count).map(Number), { ...items }).placed) {
    assert.ok(x - w / 2 >= 0 && x + w / 2 <= 860 && y - h / 2 >= 0 && y + h / 2 <= 1330);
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
