// node scripts/barang-baru.mjs: baca file link dan foto di folder barang-baru, lalu siapin baris buat tab Affiliate.
// Skrip ini nggak nulis ke sheet. Yang nulis Pencari, ikuti PENCARI.md.
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contactSheet, onWhite } from './photos.mjs';
import { parseCsv, readAffiliate, readSheet } from './sheet.mjs';

const path = (file) => fileURLToPath(new URL(`../barang-baru/${file}`, import.meta.url));
const LINK = /^https:\/\/([\w-]+\.)*(shopee\.co\.id|shope\.ee)\//;
const SHORT = /^https:\/\/(s\.shopee\.co\.id|shope\.ee)\//;

/** "Rp89.000", "89,000.00", atau "89000 - 120000" jadi angka paling kecilnya. */
export function rupiah(text) {
  const numbers = text.replace(/rp\.?/gi, ' ').split(/\s*(?:-|–|~|sampai)\s*/).map((part) => Number(part.trim().replace(/[.,]\d{1,2}$/, '').replace(/\D/g, ''))).filter(Boolean);
  return numbers.length ? Math.min(...numbers) : null;
}

/** Tebak kolom dari judulnya, karena nama kolom di file Shopee bisa berubah. Yang nggak ketemu jadi null. */
export function readLinks(text) {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, '')).filter((cells) => cells.some(Boolean));
  const find = (...patterns) => patterns.map((pattern) => header.findIndex((title) => pattern.test(title))).find((index) => index >= 0) ?? -1;
  const at = {
    name: find(/(nama|judul).*(produk|barang)|(product|item|offer).*(name|title)/i, /^(nama|judul|name|title)/i),
    price: find(/harga|price/i),
    commission: find(/(tingkat|persen).*komisi|commission.*rate/i, /komisi|commission/i),
  };
  return rows.map((cells) => {
    const links = cells.filter((cell) => LINK.test(cell));
    return {
      name: cells[at.name] ?? '',
      price: at.price >= 0 ? rupiah(cells[at.price] ?? '') : null,
      commission: at.commission >= 0 ? (cells[at.commission] ?? '').replace(/\s*%/, '').replace('.', ',') || null : null,
      // Cuma link pendek yang nyatet komisi. Link produk biasa nggak boleh kepakai.
      url: links.find((link) => SHORT.test(link)) ?? null,
    };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await mkdir(path('siap'), { recursive: true });
  const files = (await readdir(path(''), { withFileTypes: true })).filter((entry) => entry.isFile()).map(({ name }) => name);
  const lists = files.filter((name) => /\.csv$/i.test(name));
  const photos = files.filter((name) => /\.(jpe?g|png|webp|avif)$/i.test(name)).sort((a, b) => a.localeCompare(b, 'id', { numeric: true }));
  const other = files.filter((name) => !lists.includes(name) && !photos.includes(name));

  const [rows, { products }] = await Promise.all([readAffiliate(), readSheet()]);
  const lastRow = Math.max(...rows.map(({ row }) => row));
  const known = new Map(products.map(({ url, number }) => [url, number]));
  console.log(`Baris kosong pertama di tab Affiliate: ${lastRow + 1}, nomornya ${lastRow}.`);

  const all = [];
  for (const name of lists) {
    const text = await readFile(path(name), 'utf8');
    console.log(`\n## ${name}\nJudul kolom: ${parseCsv(text.replace(/^\uFEFF/, ''))[0].join(' | ')}`);
    all.push(...readLinks(text));
  }
  console.log(`\n## Barang di file: ${all.length}`);
  all.forEach(({ name, price, commission, url }, i) => {
    const wrong = [!name && 'nama kosong', !url && 'nggak ada link affiliate', known.has(url) && `udah ada di sheet, #${known.get(url)}`, !price && 'harga kosong', !commission && 'komisi kosong'].filter(Boolean);
    console.log(`${i + 1}. ${name || '(tanpa nama)'} | ${price ? `Rp${price.toLocaleString('id-ID')}` : '-'} | komisi ${commission ?? '-'} | ${url ?? '-'}${wrong.length ? ` => ${wrong.join(', ')}` : ''}`);
  });

  console.log(`\n## Foto: ${photos.length}`);
  const ready = [];
  for (const name of photos) {
    const output = `siap/${name.replace(/\.\w+$/, '')}.jpg`;
    try {
      await onWhite(await readFile(path(name)), path(output));
      ready.push({ input: path(output), label: name.slice(0, 24) });
      console.log(`- ${name} => barang-baru/${output}`);
    } catch (error) {
      console.log(`- ${name} => GAGAL dipotong: ${error.message.split('\n')[0]}`);
    }
  }
  if (ready.length) await contactSheet(ready, path('siap/cek.jpg'), { columns: Math.min(ready.length, 5), width: 300, height: 300 });
  if (ready.length) console.log('Lihat barang-baru/siap/cek.jpg: barangnya utuh, nggak ada orangnya, latarnya putih.');
  if (other.length) console.log(`\nNggak kebaca: ${other.join(', ')}`);
  if (!lists.length && !photos.length) console.log('\nFoldernya masih kosong. Taruh file dari Batch Get Link dan satu foto tiap barang.');
}
