import { fileURLToPath } from 'node:url';
import { parseSheet } from '../../scripts/parse-sheet.mjs';

const GID = { Affiliate: 1846931841, Konten: 20261225 };
export const STATUSES = ['Minta', 'Rencana', 'Siap dicek', 'Ulang', 'Diposting', 'Gagal'];

export function parseCsv(text) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',' || char === '\n') {
      rows.at(-1).push(cell.trim());
      cell = '';
      if (char === '\n') rows.push([]);
    } else if (char !== '\r') cell += char;
  }
  rows.at(-1).push(cell.trim());
  return rows;
}

/** Baris CSV jadi objek per judul kolom. `row` = nomor baris di sheet. */
export function table(text, columns, tab) {
  const [header, ...rows] = parseCsv(text);
  const missing = columns.filter((column) => !header.includes(column));
  if (missing.length) throw new Error(`Kolom ${missing.join(', ')} tidak ada di tab ${tab}. Balikin dulu judul kolomnya.`);
  return rows
    .map((cells, i) => ({ row: i + 2, ...Object.fromEntries(columns.map((column) => [column, cells[header.indexOf(column)] ?? ''])) }))
    .filter((entry) => columns.some((column) => entry[column]));
}

/** Tanggal di sheet ("22 Nov 2026") jadi "2026-11-22". Null kalau kosong atau tidak kebaca. */
export function isoDate(text) {
  const date = text ? new Date(`${text} 12:00`) : null;
  return date && !Number.isNaN(date.valueOf()) ? localDate(date) : null;
}
export const localDate = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

/** "71, 72 dan #73" jadi [71, 72, 73]. Yang bukan angka dikembalikan di `unknown`. */
export function parseNumbers(text) {
  const parts = text.split(/[\s,;+&.]+|\bdan\b/i).map((part) => part.replace(/^#/, '')).filter(Boolean);
  return { numbers: [...new Set(parts.filter((part) => /^\d+$/.test(part)).map(Number))], unknown: parts.filter((part) => !/^\d+$/.test(part)) };
}

async function get(path, type) {
  if (!process.env.SHEET_ID) process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
  const id = process.env.SHEET_ID;
  const response = await fetch(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/export?${path}`, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok || !response.headers.get('content-type')?.includes(type)) {
    throw new Error(`Sheet tidak bisa dibuka (HTTP ${response.status}). Cek internet, dan pastikan aksesnya masih "Anyone with the link".`);
  }
  return response;
}

/** Isi tab Affiliate per baris, termasuk yang belum ada foto atau link-nya. */
export const readAffiliate = async () => table(await (await get(`format=csv&gid=${GID.Affiliate}`, 'csv')).text(), ['Name', 'Link Number'], 'Affiliate').filter(({ Name }) => Name);

export async function readSheet() {
  const [book, affiliate, konten] = await Promise.all([
    get('format=xlsx', 'spreadsheetml').then((response) => response.arrayBuffer()),
    get(`format=csv&gid=${GID.Affiliate}`, 'csv').then((response) => response.text()),
    get(`format=csv&gid=${GID.Konten}`, 'csv').then((response) => response.text()),
  ]);
  const { products, skipped } = parseSheet(book);
  const details = new Map(table(affiliate, ['Link Number', 'Jenis', 'Catatan', 'Price', 'Kode Produk', 'Komisi'], 'Affiliate').map((entry) => [Number(entry['Link Number']), entry]));
  return {
    products: products.map((product) => {
      const { Jenis, Catatan, Price, 'Kode Produk': code, Komisi } = details.get(product.number) ?? {};
      return { ...product, kind: Jenis || null, note: Catatan ?? '', price: Number((Price ?? '').replace(/\D/g, '')) || null, code: code ?? '', commission: Komisi ?? '' };
    }),
    skipped,
    konten: table(konten, ['Tanggal', 'Format', 'Nomor', 'Tema', 'Status', 'Catatan', 'Hasil', 'Link TikTok'], 'Konten').map((entry) => ({
      row: entry.row,
      date: isoDate(entry.Tanggal),
      format: entry.Format,
      ...parseNumbers(entry.Nomor),
      theme: entry.Tema,
      status: entry.Status,
      note: entry.Catatan,
      folder: entry.Hasil,
    })),
  };
}
