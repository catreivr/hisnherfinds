import { XMLParser } from 'fast-xml-parser';
import { strFromU8, unzipSync } from 'fflate';

const xml = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  parseTagValue: false,
  trimValues: false,
  removeNSPrefix: true,
  // <row> juga dipakai di posisi gambar, tapi di sana isinya cuma satu angka.
  isArray: (name, path) =>
    (name === 'row' && String(path).endsWith('sheetData.row')) ||
    ['si', 'r', 'c', 'hyperlink', 'Relationship', 'oneCellAnchor', 'twoCellAnchor'].includes(name),
});

const CATEGORIES = { her: 'Her', his: 'His', both: 'Both' };
const SHOPEE_HOST = /(^|\.)(shopee\.co\.id|shope\.ee)$/;

const text = (node) => (node == null ? '' : typeof node === 'object' ? String(node['#text'] ?? '') : String(node));

function shopeeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && SHOPEE_HOST.test(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

/** Membaca ekspor .xlsx dari Google Sheets: data per baris plus foto yang nempel di baris itu. */
export function parseSheet(buffer) {
  const files = unzipSync(new Uint8Array(buffer));
  const read = (path) => (files[path] ? xml.parse(strFromU8(files[path])) : null);
  const relations = (path) =>
    new Map((read(path)?.Relationships?.Relationship ?? []).map((rel) => [rel['@Id'], rel['@Target']]));

  const sheet = read('xl/worksheets/sheet1.xml')?.worksheet;
  if (!sheet) throw new Error('Sheet pertama tidak ditemukan di file ekspor.');

  const strings = (read('xl/sharedStrings.xml')?.sst?.si ?? []).map((si) =>
    si.r ? si.r.map((run) => text(run.t)).join('') : text(si.t),
  );
  const cellText = (cell) => {
    const raw = cell['@t'] === 's' ? strings[Number(text(cell.v))] : cell['@t'] === 'inlineStr' ? text(cell.is?.t) : text(cell.v);
    return (raw ?? '').replace(/\s+/g, ' ').trim();
  };

  const rows = new Map();
  for (const row of sheet.sheetData?.row ?? []) {
    const cells = {};
    for (const cell of row.c ?? []) cells[cell['@r'].replace(/\d+/g, '')] = cellText(cell);
    rows.set(Number(row['@r']), cells);
  }

  // Kolom dicari lewat judulnya, jadi urutan kolom di sheet boleh berubah.
  const header = Object.entries(rows.get(1) ?? {});
  const column = (title) => {
    const found = header.find(([, value]) => value.toLowerCase() === title.toLowerCase());
    if (!found) throw new Error(`Kolom "${title}" tidak ada di baris pertama sheet.`);
    return found[0];
  };
  const [nameCol, categoryCol, numberCol] = ['Name', 'Category', 'Link Number'].map(column);

  const sheetRels = relations('xl/worksheets/_rels/sheet1.xml.rels');
  const links = new Map(
    (sheet.hyperlinks?.hyperlink ?? []).map((link) => [link['@ref'], sheetRels.get(link['@id'])]),
  );

  const photos = new Map();
  const drawingTarget = sheetRels.get(sheet.drawing?.['@id']);
  if (drawingTarget) {
    const name = drawingTarget.split('/').pop();
    const drawing = read(`xl/drawings/${name}`)?.wsDr ?? {};
    const media = relations(`xl/drawings/_rels/${name}.rels`);
    for (const anchor of [...(drawing.oneCellAnchor ?? []), ...(drawing.twoCellAnchor ?? [])]) {
      const target = media.get(anchor.pic?.blipFill?.blip?.['@embed']);
      const row = Number(text(anchor.from?.row)) + 1;
      if (target && !photos.has(row)) photos.set(row, files[`xl/media/${target.split('/').pop()}`]);
    }
  }

  const products = [];
  const skipped = [];
  for (const [row, cells] of rows) {
    const name = cells[nameCol];
    if (row === 1 || !name) continue;

    const number = Number(cells[numberCol]);
    const url = shopeeUrl(links.get(`${nameCol}${row}`));
    const photo = photos.get(row);
    const reason =
      !Number.isInteger(number) || number < 1 ? 'nomor tidak valid'
      : !url ? 'link Shopee belum ada'
      : !photo ? 'foto belum ada'
      : null;
    if (reason) {
      skipped.push({ row, name, reason });
      continue;
    }
    products.push({ number, name, category: CATEGORIES[(cells[categoryCol] ?? '').toLowerCase()] ?? null, url, photo });
  }

  const numbers = new Set(products.map((product) => product.number));
  if (numbers.size !== products.length) throw new Error('Ada nomor produk yang dobel di sheet.');
  products.sort((a, b) => a.number - b.number);
  return { products, skipped };
}
