import { expect, test } from 'vitest';
import { filterProducts, latestProducts } from './search.js';

const products = [
  { number: 1, name: 'Arrow Bag', category: 'Her' },
  { number: 2, name: 'Cap', category: 'His' },
  { number: 3, name: 'Cape top', category: 'Her' },
  { number: 4, name: 'Foldable Headphone', category: 'Both' },
  { number: 5, name: 'Blow Flats Brown', category: 'Her' },
  { number: 6, name: 'Satin Pants', category: null },
  { number: 14, name: 'Tumbler', category: 'His' },
  { number: 15, name: 'Liquid Brun Perfume', category: null },
];
const find = (query, category = 'all') => filterProducts(products, { category, query }).map((p) => p.number);

test('kategori ikut menampilkan Both, tanpa kategori cuma di Semua', () => {
  expect(find('')).toHaveLength(8);
  expect(find('', 'Her')).toEqual([1, 3, 4, 5]);
  expect(find('', 'His')).toEqual([2, 4, 14]);
});

test('barang baru di Her dan His cuma punyanya sendiri, di Semua campur', () => {
  const latest = (category, count) => latestProducts(products, category, count).map((p) => p.number);
  expect(latest('Her')).toEqual([5, 3, 1]);
  expect(latest('His')).toEqual([14, 2]);
  expect(latest('all', 4)).toEqual([15, 14, 6, 5]);
});

test('nomor dicocokkan persis', () => {
  expect(find('4')).toEqual([4]);
  expect(find('#14')).toEqual([14]);
});

test('kata Indonesia menemukan nama Inggris, juga saat baru setengah diketik', () => {
  expect(find('tas')).toEqual([1]);
  expect(find('topi')).toEqual([2]);
  expect(find('celana')).toEqual([6]);
  expect(find('sepa')).toEqual([5]);
  expect(find('sepatu coklat')).toEqual([5]);
  expect(find('sepatu hitam')).toEqual([]);
  expect(find('parfum')).toEqual([15]);
});
