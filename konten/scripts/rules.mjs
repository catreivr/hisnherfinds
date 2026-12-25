import { chatTiming, FPS, PALETTES, wrap } from '../src/layout.js';

export const GACHA_KINDS = { Her: ['Atasan', 'Bawahan', 'Sepatu', 'Tas'], His: ['Atasan', 'Bawahan', 'Sepatu', 'Aksesori'] };
// #30: garis ukuran dari foto tokonya masih ikut. #36: selendangnya panjang, jadi bajunya kelihatan melayang.
const NOT_IN_GACHA = [30, 36];
const PRICE = /\b(rp\.?\s*\d|harga\w*|diskon|promo|gratis|murah|termurah|cashback|voucher|ongkir|\d+\s?(rb|ribu|k|jt|juta)\b|\d+\s?%)/i;
const EMOJI = /\p{Extended_Pictographic}/u;

/** Barang yang boleh diacak di gacha, per jenis. */
export const gachaPool = (items, category, kind) =>
  Object.keys(items)
    .map(Number)
    .filter((number) => items[number].kind === kind && [category, 'Both'].includes(items[number].category) && !NOT_IN_GACHA.includes(number));

/** Nomor yang dicatat di kolom Nomor. Untuk gacha cuma hasil akhirnya, bukan semua yang diacak. */
export function numbersOf(spec) {
  if (spec.format === 'Chat') return [...new Set((spec.messages ?? []).flatMap((message) => message.photos ?? []))];
  if (spec.format === 'Gacha') return spec.finals ?? [];
  return (spec.pages ?? []).flat();
}

/** Caption siap tempel. Link-nya ditulis utuh karena di TikTok iPhone bisa disalin. */
export function captionText(spec, items) {
  const links = numbersOf(spec).map((number) => `${number} ${items[number].name}: ${items[number].url}`).join('\n');
  const parts =
    spec.format === 'Gacha'
      ? [`Outfit terakhir di video:\n${links}`, 'Dapat nomor lain? Ketik nomornya di hisnherfinds.vercel.app']
      : [links, 'Semua barang ada di hisnherfinds.vercel.app, tinggal ketik nomornya'];
  return `${[spec.caption.trim(), ...parts, spec.hashtags.join(' ')].join('\n\n')}\n`;
}

/** Teks yang kelihatan penonton, termasuk caption. */
const textsOf = (spec) => [spec.postTitle, ...(spec.title ?? []), ...(spec.messages ?? []).map((message) => message.text), ...(spec.texts ?? []).flat(), spec.caption].filter(Boolean);

const pair = (title, max) => Array.isArray(title) && title.length === 2 && title.every((line) => typeof line === 'string' && line.trim() && line.length <= max);

const CHECKS = {
  Chat(spec, problem) {
    if (!pair(spec.title, 24)) problem('title harus 2 baris, masing-masing maksimal 24 huruf');
    if (!['her', 'his'].includes(spec.owner ?? 'her')) problem('owner harus her atau his');
    if (!['typing', 'none'].includes(spec.ending ?? 'typing')) problem('ending harus typing atau none');
    const messages = spec.messages ?? [];
    if (messages.length < 6) return problem('pesannya minimal 6');
    messages.forEach((message, i) => {
      const where = `pesan ke-${i + 1}`;
      if (!['her', 'his'].includes(message.from)) problem(`${where}: from harus her atau his`);
      if (Boolean(message.text) === Boolean(message.photos)) return problem(`${where}: isi salah satu, text atau photos`);
      if (message.photos && !(message.photos.length >= 1 && message.photos.length <= 4)) problem(`${where}: fotonya 1 sampai 4`);
      if (message.text && wrap(message.text).length > 3) problem(`${where}: kepanjangan, maksimal 3 baris`);
      if (message.text && Math.max(...wrap(message.text).map((line) => line.length)) > 24) problem(`${where}: ada kata yang lebih dari 24 huruf`);
      if (message.shout && message.text.length > 8) problem(`${where}: shout maksimal 8 huruf`);
      if (EMOJI.test(message.text ?? '')) problem(`${where}: jangan pakai emoji di video`);
    });
    if (messages.slice(0, 2).some((message) => message.photos)) problem('dua pesan pertama harus teks, karena langsung kelihatan dari awal');
    const seconds = chatTiming(spec).duration / FPS;
    if (seconds < 14 || seconds > 35) problem(`durasinya ${seconds.toFixed(0)} detik, harus 14 sampai 35`);
    const count = numbersOf(spec).length;
    if (count < 2 || count > 6) problem(`barangnya ${count}, harus 2 sampai 6`);
  },
  Gacha(spec, problem, items) {
    const kinds = GACHA_KINDS[spec.category];
    if (!kinds) return problem('category harus Her atau His');
    if (!Array.isArray(spec.texts) || spec.texts.length !== 4 || spec.texts.some((text) => !Array.isArray(text) || text.length !== 2)) problem('texts harus 4 pasang [judul, keterangan]');
    else if (spec.texts.some(([title, note]) => !title || title.length > 18 || note.length > 32)) problem('judul gacha maksimal 18 huruf, keterangannya maksimal 32');
    if (spec.texts?.flat().some((text) => EMOJI.test(text))) problem('jangan pakai emoji di video');
    const finals = spec.finals ?? [];
    for (const kind of kinds) {
      const pool = gachaPool(items, spec.category, kind);
      if (pool.length < 3) problem(`${kind} ${spec.category} cuma ${pool.length}, minimal 3`);
      if (finals.filter((number) => pool.includes(number)).length !== 1) problem(`finals harus punya tepat satu ${kind} ${spec.category} yang boleh dipakai di gacha`);
    }
    if (finals.length !== 4) problem('finals harus 4 nomor');
  },
  Carousel(spec, problem) {
    if (!pair(spec.title, 26)) problem('title harus 2 baris, masing-masing maksimal 26 huruf');
    if (spec.title?.some((line) => EMOJI.test(line))) problem('jangan pakai emoji di slide');
    if (!spec.postTitle?.trim() || spec.postTitle.length > 90) problem('postTitle harus diisi, maksimal 90 huruf');
    if (/https?:|#/.test(spec.postTitle ?? '')) problem('postTitle jangan berisi link atau hashtag');
    const pages = spec.pages ?? [];
    if (pages.length < 1 || pages.length > 3) problem('halaman barangnya 1 sampai 3');
    if (pages.some((page) => page.length < 2 || page.length > 9)) problem('tiap halaman isinya 2 sampai 9 barang');
  },
};

/** Daftar masalah di isi konten. Kosong berarti siap dirender. */
export function checkSpec(spec, items, history = []) {
  const problems = [];
  const problem = (text) => void problems.push(text);
  if (!CHECKS[spec.format]) return [`format "${spec.format}" tidak dikenal`];

  const numbers = numbersOf(spec);
  const missing = numbers.filter((number) => !items[number]);
  if (missing.length) return [`nomor ${missing.join(', ')} tidak ada di tab Affiliate`];
  if (new Set(numbers).size !== numbers.length) problem('ada nomor yang dobel');

  CHECKS[spec.format](spec, problem, items);
  if (!PALETTES[spec.palette]) problem(`palette harus salah satu dari ${Object.keys(PALETTES).join(', ')}`);
  if (!spec.theme?.trim()) problem('theme belum diisi');
  if (!spec.caption?.trim() || spec.caption.length > 200) problem('caption harus diisi, maksimal 200 huruf');
  if (!Array.isArray(spec.hashtags) || spec.hashtags.length < 2 || spec.hashtags.length > 5 || spec.hashtags.some((tag) => !/^#[\p{L}\p{N}_]+$/u.test(tag))) problem('hashtags harus 2 sampai 5, diawali #');

  for (const text of textsOf(spec)) if (PRICE.test(text)) problem(`jangan nyebut harga atau promo: "${text}"`);
  const opening = (entry) => JSON.stringify(entry.title ?? entry.texts?.[0]).toLowerCase();
  if (history.some((entry) => opening(entry) === opening(spec))) problem('judulnya sama persis dengan konten sebelumnya');
  return problems;
}

/** Masalah di satu baris permintaan, sebelum idenya dibikin. */
export function checkRequest({ format, numbers, unknown, status }, items) {
  const problems = [];
  if (!CHECKS[format]) problems.push(format ? `format "${format}" tidak dikenal` : 'kolom Format belum diisi');
  if (unknown.length) problems.push(`"${unknown.join(' ')}" di kolom Nomor bukan nomor barang`);
  const missing = numbers.filter((number) => !items[number]);
  if (missing.length) problems.push(`nomor ${missing.join(', ')} nggak ada di tab Affiliate`);
  // Baris Ulang sudah pernah jadi, jadi jumlah barangnya tidak perlu dicek lagi.
  if (missing.length || !numbers.length || status === 'Ulang') return problems;

  if (format === 'Chat' && (numbers.length < 2 || numbers.length > 6)) problems.push(`Chat butuh 2 sampai 6 barang, ini ${numbers.length}`);
  if (format === 'Carousel' && (numbers.length < 2 || numbers.length > 27)) problems.push(`Carousel butuh 2 sampai 27 barang, ini ${numbers.length}`);
  if (format === 'Gacha') {
    const fits = Object.entries(GACHA_KINDS).some(([category, kinds]) => {
      const used = numbers.map((number) => kinds.find((kind) => gachaPool(items, category, kind).includes(number)));
      return used.every(Boolean) && new Set(used).size === used.length;
    });
    if (!fits) problems.push('Gacha cuma bisa nerima paling banyak satu atasan, satu bawahan, satu sepatu, dan satu tas (Her) atau aksesori (His) dari kategori yang sama');
  }
  return problems;
}
