import { strToU8, zipSync } from 'fflate';
import { expect, test } from 'vitest';
import { parseSheet } from './parse-sheet.mjs';

const rels = (items) =>
  `<Relationships>${items.map(([id, target]) => `<Relationship Id="${id}" Target="${target}"/>`).join('')}</Relationships>`;

function workbook(rows, { header = ['Pics', 'Name', 'Category', 'Price', 'Link Number'] } = {}) {
  const cell = (ref, value) => `<c r="${ref}" t="inlineStr"><is><t>${value}</t></is></c>`;
  const line = (values, row) => `<row r="${row}">${values.map((value, i) => cell(`${'ABCDE'[i]}${row}`, value)).join('')}</row>`;
  const nameCol = 'ABCDE'[header.indexOf('Name')];
  const values = (row) => header.map((title) => ({ Name: row.name, Category: row.category, 'Link Number': row.number })[title] ?? '');
  const linked = rows.map((row, i) => ({ ...row, at: i + 2 })).filter((row) => row.url);
  const pictured = rows.map((row, i) => ({ ...row, at: i + 1 })).filter((row) => row.photo);
  return zipSync({
    'xl/worksheets/sheet1.xml': strToU8(
      `<worksheet><sheetData>${line(header, 1)}${rows.map((row, i) => line(values(row), i + 2)).join('')}</sheetData>` +
        `<hyperlinks>${linked.map((row) => `<hyperlink r:id="l${row.at}" ref="${nameCol}${row.at}"/>`).join('')}</hyperlinks><drawing r:id="d"/></worksheet>`,
    ),
    'xl/worksheets/_rels/sheet1.xml.rels': strToU8(
      rels([['d', '../drawings/drawing1.xml'], ...linked.map((row) => [`l${row.at}`, row.url])]),
    ),
    'xl/drawings/drawing1.xml': strToU8(
      `<xdr:wsDr>${pictured.map((row) => `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:row>${row.at}</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="p${row.at}"/></xdr:blipFill></xdr:pic></xdr:oneCellAnchor>`).join('')}</xdr:wsDr>`,
    ),
    'xl/drawings/_rels/drawing1.xml.rels': strToU8(rels(pictured.map((row) => [`p${row.at}`, `../media/${row.photo}`]))),
    ...Object.fromEntries(pictured.map((row) => [`xl/media/${row.photo}`, strToU8(row.photo)])),
  });
}

const row = (over) => ({ number: 1, name: 'Tas', category: 'Her', url: 'https://s.shopee.co.id/a', photo: 'a.jpg', ...over });
const photoName = (product) => new TextDecoder().decode(product.photo);

test('foto dan link ikut barisnya, bukan urutannya', () => {
  const { products } = parseSheet(workbook([
    row({ number: 2, name: ' Topi  hitam ', category: 'his', url: 'https://s.shopee.co.id/b?x=1&amp;y=2', photo: 'z.png' }),
    row({ photo: 'a.jpg' }),
  ]));
  expect(products.map((p) => [p.number, p.name, p.category, p.url, photoName(p)])).toEqual([
    [1, 'Tas', 'Her', 'https://s.shopee.co.id/a', 'a.jpg'],
    [2, 'Topi hitam', 'His', 'https://s.shopee.co.id/b?x=1&y=2', 'z.png'],
  ]);
});

test('urutan kolom boleh berubah', () => {
  const { products } = parseSheet(workbook([row()], { header: ['Pics', 'Link Number', 'Category', 'Name', 'Price'] }));
  expect(products[0]).toMatchObject({ number: 1, name: 'Tas', category: 'Her' });
});

test('baris yang belum lengkap dilewati, kategori kosong tetap masuk', () => {
  const { products, skipped } = parseSheet(workbook([
    row({ category: '' }),
    row({ number: 2, url: null }),
    row({ number: 3, photo: null }),
    row({ number: 4, url: 'javascript:alert(1)' }),
    row({ number: 5, url: 'https://shopee.co.id.contoh.com/a' }),
    row({ number: 6, name: '' }),
  ]));
  expect(products.map((p) => [p.number, p.category])).toEqual([[1, null]]);
  expect(skipped.map((s) => s.reason)).toEqual(['link Shopee belum ada', 'foto belum ada', 'link Shopee belum ada', 'link Shopee belum ada']);
});

test('nomor dobel dan kolom hilang bikin sync gagal', () => {
  expect(() => parseSheet(workbook([row(), row({ photo: 'b.jpg' })]))).toThrow('dobel');
  expect(() => parseSheet(workbook([row()], { header: ['Pics', 'Nama', 'Category', 'Price', 'Link Number'] }))).toThrow('"Name"');
});
