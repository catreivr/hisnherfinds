import { chatTiming, fitSans, FPS, HIS_HER_TEXT, PALETTES, wrap } from '../src/layout.js';
import { daysBetween } from './sheet.mjs';

export const GACHA_KINDS = { Her: ['Atasan', 'Bawahan', 'Sepatu', 'Tas'], His: ['Atasan', 'Bawahan', 'Sepatu', 'Aksesori'] };
// Sisa background atau garis ukuran di fotonya kelihatan di latar polos. Di Chat aman, karena fotonya di kartu putih.
export const NOT_CLEAN = [15, 28, 30, 46];
// #30: garis ukuran dari foto tokonya masih ikut. #36: selendangnya panjang, jadi bajunya kelihatan melayang.
const NOT_IN_GACHA = [30, 36];
// #51 dan #52 kegedean buat keluar dari tas.
const NOT_IN_BAG = [...NOT_CLEAN, 51, 52];
// #33 difoto dari atas, jadi nggak nyambung di bawah celana.
const NOT_IN_MAKEOVER = [30, 33];
const CAP = /\b(cap|hat|topi|beanie)\b/i;
const BROOCH = /\b(brooch|bros|pin)\b/i;
const BEFORE = ['Topi', 'Atasan', 'Bawahan', 'Sepatu'];
const AFTER = ['Atasan', 'Aksesori', 'Bawahan', 'Sepatu'];
const LINES = ['his', 'wait', 'Topi', 'Sepatu', 'Bawahan', 'Atasan', 'Aksesori', 'done', 'again', 'no', 'close'];

/** Video harian, gantian. Gacha, Isi Tas, dan Dirombak cuma dibikin kalau diminta. */
export const DAILY_VIDEOS = ['Chat', 'Cowok vs cewek'];
export const REST_DAYS = 3;
export const THEME_DAYS = 7;

/**
 * Isi dua slot hari ini: satu Carousel dan satu video. Rencana dipakai dulu, sisanya format pilihan sendiri.
 * `history` = konten yang sudah jadi, `taken` = format yang hari ini sudah dibikin atau diminta, `plans` = baris Rencana buat hari ini.
 */
export function fillSlots(history, taken = [], plans = []) {
  const last = (format) => history.filter((entry) => entry.format === format).map(({ date }) => date).sort().at(-1) ?? '';
  const isVideo = (format) => format !== 'Carousel';
  const video = [...DAILY_VIDEOS].sort((a, b) => last(a).localeCompare(last(b)))[0];
  const slots = [];
  if (!taken.includes('Carousel')) slots.push(plans.find(({ format }) => format === 'Carousel') ?? { format: 'Carousel' });
  if (!taken.some(isVideo)) slots.push(plans.find(({ format }) => isVideo(format)) ?? { format: video });
  return slots.slice(0, Math.max(0, 2 - taken.length));
}

/** Kelompok barang yang bisa jadi satu Carousel. Urutannya dari yang paling didahuluin. */
const GEAR = /\b(gym|lari|running|run|olahraga)\b/i;
const isGear = (item) => GEAR.test(`${item.name} ${item.note ?? ''}`);
/** Barang yang cuma masuk akal buat olahraga. Smartwatch dan jaket UV juga dipakai sehari-hari, jadi nggak termasuk. */
export const isSportOnly = (item) => isGear(item) && !/\b(watch|jacket)\b/i.test(item.name);
const everyday = (item) => !isSportOnly(item);
const SPORT_TALK = /\b(gym|lari|lari-lari|jogging|run|running|olahraga|workout|maraton|marathon|sepedaan|futsal|badminton|padel|pilates|yoga|keringat|keringetan)\b/i;
export const GROUPS = {
  'Kado buat cowok': (item) => ['His', 'Both'].includes(item.category) && (['Aksesori', 'Lainnya', 'Tas', 'Atasan'].includes(item.kind) || isGear(item)),
  'Atasan cewek': (item) => item.category === 'Her' && item.kind === 'Atasan' && everyday(item),
  'Tas cewek': (item) => item.category === 'Her' && item.kind === 'Tas',
  'Perlengkapan lari dan gym': isGear,
  'Sepatu cewek': (item) => item.category === 'Her' && item.kind === 'Sepatu' && everyday(item),
  'Barang wajib di tas cewek': (item) => item.category === 'Her' && item.kind === 'Lainnya',
  'Celana dan rok cewek': (item) => item.category === 'Her' && item.kind === 'Bawahan' && everyday(item),
  'Aksesori cewek': (item) => item.category === 'Her' && item.kind === 'Aksesori' && everyday(item),
  'Atasan cowok': (item) => item.category === 'His' && item.kind === 'Atasan' && everyday(item),
  'Celana cowok': (item) => item.category === 'His' && item.kind === 'Bawahan' && everyday(item),
};

/** Kode Produk Shopee yang rapi, contoh ABC-DEF-GHI. Null kalau bentuknya salah. */
export function productCode(text) {
  const letters = text.toUpperCase().replace(/[\s-]/g, '');
  return /^[A-Z0-9]{9}$/.test(letters) ? letters.match(/.{3}/g).join('-') : null;
}

/** "under 100k" di judul Carousel jadi 100000. */
const BUDGET = /\bunder (\d+)k\b/i;
export const budgetOf = (text) => (BUDGET.test(text ?? '') ? Number(text.match(BUDGET)[1]) * 1000 : null);
/** Harga di Shopee bisa naik, jadi barangnya harus minimal 10% di bawah batas judulnya. */
export const underBudget = (price, budget) => price > 0 && price <= budget * 0.9;
export const isSoldOut = ({ note }) => /stok habis/i.test(note ?? '');
const PRICE = /\b(rp\.?\s*\d|harga\w*|diskon|promo|gratis|murah|termurah|cashback|voucher|ongkir|\d+\s?(rb|ribu|k|jt|juta)\b|\d+\s?%)/i;
const EMOJI = /\p{Extended_Pictographic}/u;

/** Barang yang boleh diacak di gacha, per jenis. */
export const gachaPool = (items, category, kind) =>
  Object.keys(items)
    .map(Number)
    .filter((number) => items[number].kind === kind && [category, 'Both'].includes(items[number].category) && !NOT_IN_GACHA.includes(number));

/** Barang yang boleh keluar dari tas. */
export const fitsInBag = (items, number) => ['Lainnya', 'Aksesori'].includes(items[number].kind) && !NOT_IN_BAG.includes(number);

/** Tempat barang di badan buat Dirombak: Topi, Atasan, Bawahan, Sepatu, atau Aksesori. Null kalau nggak cocok. */
export function makeoverSlot(items, number) {
  const { kind, category, name } = items[number];
  if (category !== 'His' || NOT_IN_MAKEOVER.includes(number)) return null;
  if (['Atasan', 'Bawahan', 'Sepatu'].includes(kind)) return kind;
  return kind === 'Aksesori' ? (CAP.test(name) ? 'Topi' : 'Aksesori') : null;
}
export const isBrooch = (item) => BROOCH.test(item.name);

/** Nomor yang dicatat di kolom Nomor. Untuk gacha cuma hasil akhirnya, bukan semua yang diacak. */
export function numbersOf(spec) {
  if (spec.format === 'Chat') return [...new Set((spec.messages ?? []).flatMap((message) => message.photos ?? []))];
  if (spec.format === 'Gacha') return spec.finals ?? [];
  if (spec.format === 'Isi Tas') return [spec.bag, ...(spec.items ?? []).map((item) => item.n)].filter(Boolean);
  if (spec.format === 'Cowok vs cewek') return [spec.his, spec.bag, ...(spec.items ?? []).map((item) => item.n)].filter(Boolean);
  if (spec.format === 'Dirombak') return [...AFTER.map((slot) => spec.after?.[slot]), ...BEFORE.map((slot) => spec.before?.[slot])].filter(Boolean);
  return (spec.pages ?? []).flat();
}

/** Caption siap tempel. Link-nya ditulis utuh karena di TikTok iPhone bisa disalin. */
export function captionText(spec, items) {
  const list = (numbers) => numbers.map((number) => `${number} ${items[number].name}: ${items[number].url}`).join('\n');
  const links = spec.format === 'Dirombak' ? `Sesudah dirombak:\n${list(AFTER.map((slot) => spec.after[slot]))}\n\nSebelumnya:\n${list(BEFORE.map((slot) => spec.before[slot]))}` : list(numbersOf(spec));
  const parts =
    spec.format === 'Gacha'
      ? [`Outfit terakhir di video:\n${links}`, 'Dapat nomor lain? Ketik nomornya di hisnherfinds.vercel.app']
      : [links, 'Semua barang ada di hisnherfinds.vercel.app, tinggal ketik nomornya'];
  return `${[spec.caption.trim(), ...parts, spec.hashtags.join(' ')].join('\n\n')}\n`;
}

/** Teks yang kelihatan penonton, termasuk caption. */
const textsOf = (spec) =>
  [spec.postTitle, spec.title, spec.who, spec.tag, spec.messages?.map((message) => message.text), spec.texts, spec.items?.map((item) => item.text), spec.answer, spec.punch, spec.close, Object.values(spec.lines ?? {}), spec.caption].flat(2).filter(Boolean);

const pair = (title, max) => Array.isArray(title) && title.length === 2 && title.every((line) => typeof line === 'string' && line.trim() && line.length <= max);

/** Pastikan teksnya masih kebaca di HP setelah dikecilin supaya muat. */
const readable = (rows, size) => fitSans(rows, size) >= size.min;
const headAndNote = (texts, name, problem) => {
  if (!pair(texts, 60)) return problem(`${name} harus 2 teks: judul dan keterangan`);
  if (!readable([texts[0]], HIS_HER_TEXT.head)) problem(`${name}: "${texts[0]}" kepanjangan, sekitar 20 huruf`);
  if (!readable([texts[1]], HIS_HER_TEXT.note)) problem(`${name}: "${texts[1]}" kepanjangan, sekitar 32 huruf`);
};
const emojiInVideo = (texts, problem) => void (texts.flat().some((text) => EMOJI.test(text ?? '')) && problem('jangan pakai emoji di video'));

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
    if (!messages.slice(0, 2).some((message) => message.photos)) problem('salah satu dari dua pesan pertama harus foto, supaya barangnya kelihatan dari detik pertama');
    if (!messages.slice(0, 2).some((message) => message.text)) problem('salah satu dari dua pesan pertama harus teks, supaya ceritanya langsung kebaca');
    const seconds = chatTiming(spec).duration / FPS;
    if (seconds < 12 || seconds > 20) problem(`durasinya ${seconds.toFixed(1)} detik, harus 12 sampai 20. ${seconds > 20 ? 'Kurangi atau pendekin pesannya' : 'Tambah pesannya'}`);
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
  Carousel(spec, problem, items) {
    const layout = spec.layout ?? 'kategori';
    if (!pair(spec.title, 26)) problem('title harus 2 baris, masing-masing maksimal 26 huruf');
    if (spec.title?.some((line) => EMOJI.test(line))) problem('jangan pakai emoji di slide');
    if (!spec.postTitle?.trim() || spec.postTitle.length > 90) problem('postTitle harus diisi, maksimal 90 huruf');
    if (/https?:|#/.test(spec.postTitle ?? '')) problem('postTitle jangan berisi link atau hashtag');
    const pages = spec.pages ?? [];
    const chosen = pages.flat().filter((number) => !(spec.requested ?? []).includes(number));
    const dirty = chosen.filter((number) => NOT_CLEAN.includes(number));
    if (dirty.length) problem(`foto ${dirty.map((number) => `#${number}`).join(', ')} masih ada sisa background-nya`);
    if (!pages.flat().includes(spec.cover)) problem('cover harus salah satu nomor di pages');
    if (layout === 'kategori') {
      if (spec.title?.join(' ').trim().split(/\s+/).length > 5) problem('judul di cover maksimal 5 kata');
      if (pages.length < 1 || pages.length > 2 || pages.some((page) => page.length < 4 || page.length > 6)) problem('layout kategori isinya 1 atau 2 halaman, masing-masing 4 sampai 6 barang');
      const group = GROUPS[spec.group];
      const other = group ? chosen.filter((number) => !group(items[number])) : [];
      if (!group) problem(`group harus salah satu dari: ${Object.keys(GROUPS).join(', ')}`);
      if (other.length) problem(`${other.map((number) => `#${number} ${items[number].name}`).join(', ')} bukan ${spec.group}`);
    } else if (layout === 'satu bawahan') {
      const kinds = (pages[0] ?? []).map((number) => items[number].kind);
      if (pages.length !== 1 || kinds.length !== 9 || kinds.filter((kind) => kind === 'Bawahan').length !== 1 || kinds.filter((kind) => kind === 'Atasan').length !== 8) problem('layout satu bawahan isinya 1 halaman: satu Bawahan dan delapan Atasan');
    } else if (layout === 'outfit') {
      if (pages.length < 1 || pages.length > 3 || pages.some((page) => page.length < 2 || page.length > 9)) problem('layout outfit isinya 1 sampai 3 halaman, masing-masing 2 sampai 9 barang');
    } else problem('layout harus kategori, satu bawahan, atau outfit');

    const budgets = [budgetOf(spec.title?.join(' ')), budgetOf(spec.postTitle)];
    if (budgets[0] !== budgets[1]) problem('budget di title dan postTitle harus sama');
    const over = budgets[0] ? pages.flat().filter((number) => !underBudget(items[number].price, budgets[0])) : [];
    if (over.length) problem(`harga ${over.map((number) => `#${number}`).join(', ')} kurang dari 10% di bawah batas judulnya, atau kosong di sheet`);
  },
  'Cowok vs cewek'(spec, problem, items) {
    const things = spec.items ?? [];
    for (const name of ['title', 'who', 'answer', 'close']) headAndNote(spec[name], name, problem);
    if (things.length < 5 || things.length > 7) return problem('bawaan hers harus 5 sampai 7 barang');
    if (!['His', 'Both'].includes(items[spec.his]?.category)) return problem('his harus satu nomor dengan kategori His atau Both');
    if (items[spec.bag]?.kind !== 'Tas' || items[spec.bag].category !== 'Her') problem('bag harus nomor Tas dengan kategori Her');
    for (const { n, text } of things) {
      if (!items[n]) return problem('tiap barang harus punya n dan text');
      if (!['Her', 'Both'].includes(items[n].category) || items[n].kind === 'Tas') problem(`#${n} ${items[n].name} bukan barang Her yang bisa keluar dari tas`);
      if (!text?.trim() || !readable([text], HIS_HER_TEXT.note)) problem(`#${n}: text harus diisi, sekitar 32 huruf`);
    }
    const dirty = numbersOf(spec).filter((number) => NOT_CLEAN.includes(number));
    if (dirty.length) problem(`foto ${dirty.map((number) => `#${number}`).join(', ')} masih ada sisa background-nya`);
    if (!spec.tag?.trim() || spec.tag.length > 16) problem('tag harus diisi, maksimal 16 huruf, contoh "dibawain him"');
    for (const text of [spec.who, spec.answer, spec.close].flat()) {
      const count = text?.match(/(\d+) barang/)?.[1];
      if (count && Number(count) !== things.length) problem(`"${text}" nggak cocok, barangnya ada ${things.length}`);
    }
    emojiInVideo([spec.title, things.map(({ text }) => text), spec.who, spec.answer, spec.close, spec.tag ?? ''], problem);
  },
  'Isi Tas'(spec, problem, items) {
    const things = spec.items ?? [];
    for (const name of ['title', 'answer', 'punch', 'close']) headAndNote(spec[name], name, problem);
    if (!['her', 'his'].includes(spec.owner)) return problem('owner harus her atau his');
    if (things.length < 4 || things.length > 5) return problem('barang yang keluar harus 4 atau 5');
    const belongs = (number, of) => ['Both', of === 'her' ? 'Her' : 'His'].includes(items[number].category);
    if (items[spec.bag]?.kind !== 'Tas' || !belongs(spec.bag, spec.owner)) problem(`bag harus nomor Tas dengan kategori ${spec.owner === 'her' ? 'Her' : 'His'}`);
    for (const { n, of, text } of things) {
      if (!items[n]) return problem('tiap barang harus punya n, of, dan text');
      if (!fitsInBag(items, n)) problem(`#${n} ${items[n].name} nggak cocok keluar dari tas`);
      if (!['her', 'his'].includes(of) || !belongs(n, of)) problem(`#${n}: of harus sesuai kategorinya di sheet`);
      if (!text?.trim() || !readable([text], HIS_HER_TEXT.note)) problem(`#${n}: text harus diisi, sekitar 32 huruf`);
    }
    if (things.at(-1).of === things.at(-2).of) problem('barang terakhir harus punya orang yang beda dari barang sebelumnya, itu kejutannya');
    emojiInVideo([spec.title, things.map(({ text }) => text), spec.answer, spec.punch, spec.close], problem);
  },
  Dirombak(spec, problem, items) {
    if (!pair(spec.title, 40) || !readable(spec.title, HIS_HER_TEXT.line)) problem('title harus 2 baris, masing-masing sekitar 20 huruf');
    for (const [name, slots] of Object.entries({ before: BEFORE, after: AFTER })) for (const slot of slots) {
      const number = spec[name]?.[slot];
      if (!number || makeoverSlot(items, number) !== slot) problem(`${name}.${slot} harus nomor ${slot} His yang boleh dipakai di Dirombak`);
    }
    for (const name of LINES) {
      const text = spec.lines?.[name];
      if (typeof text !== 'string' || !text.trim()) problem(`lines.${name} belum diisi`);
      else if (wrap(text, 18).length > 2 || !readable(wrap(text, 18), HIS_HER_TEXT.line)) problem(`lines.${name} kepanjangan, maksimal 2 baris`);
    }
    if (spec.lines?.no?.length > 8) problem('lines.no maksimal 8 huruf');
    emojiInVideo([spec.title, Object.values(spec.lines ?? {})], problem);
  },
};
// Carousel warnanya tetap. Sisanya selalu biru his dan kuning her.
const NO_PALETTE = ['Carousel', 'Isi Tas', 'Dirombak', 'Cowok vs cewek'];

const dateOf = (folder) => folder?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];

/**
 * Daftar masalah di isi konten. Kosong berarti siap dirender. `history` = isi konten lain, dengan nama `folder`-nya.
 * Nomor di `spec.requested` diminta pemilik akun, jadi boleh dipakai lagi walau baru muncul.
 */
export function checkSpec(spec, items, history = []) {
  const problems = [];
  const problem = (text) => void problems.push(text);
  if (!CHECKS[spec.format]) return [`format "${spec.format}" tidak dikenal`];

  const numbers = numbersOf(spec);
  const missing = numbers.filter((number) => !items[number]);
  if (missing.length) return [`nomor ${missing.join(', ')} tidak ada di tab Affiliate`];
  if (new Set(numbers).size !== numbers.length) problem('ada nomor yang dobel');

  CHECKS[spec.format](spec, problem, items);
  if (!NO_PALETTE.includes(spec.format) && !PALETTES[spec.palette]) problem(`palette harus salah satu dari ${Object.keys(PALETTES).join(', ')}`);
  if (!spec.theme?.trim()) problem('theme belum diisi');
  if (!spec.caption?.trim() || spec.caption.length > 200) problem('caption harus diisi, maksimal 200 huruf');
  if (!Array.isArray(spec.hashtags) || spec.hashtags.length < 2 || spec.hashtags.length > 5 || spec.hashtags.some((tag) => !/^#[\p{L}\p{N}_]+$/u.test(tag))) problem('hashtags harus 2 sampai 5, diawali #');

  // Soft flask buat minum malam atau kaos kaki lari buat kedinginan itu salah pakai. Di Dirombak justru itu leluconnya.
  if (spec.format !== 'Dirombak') {
    const lines = new Map((spec.items ?? []).map(({ n, text }) => [n, text]));
    const topic = [spec.theme, spec.group, spec.postTitle, spec.title, spec.texts?.[0], spec.format === 'Carousel' && spec.caption, spec.format === 'Chat' && textsOf(spec)].flat(2).filter(Boolean).join(' ');
    const misused = numbers.filter((number) => isSportOnly(items[number]) && !(spec.requested ?? []).includes(number) && !SPORT_TALK.test(`${topic} ${lines.get(number) ?? ''}`));
    if (misused.length) problem(`${misused.map((number) => `#${number} ${items[number].name}`).join(', ')} itu barang olahraga, jadi situasinya harus soal lari, gym, atau olahraga`);
  }

  // Budget cuma boleh di judul Carousel.
  const titles = spec.format === 'Carousel' ? [spec.title?.join(' '), spec.postTitle] : [];
  const texts = [...titles.filter(Boolean).map((text) => text.replace(BUDGET, '')), ...textsOf(spec).filter((text) => !titles.length || (text !== spec.postTitle && !spec.title?.includes(text)))];
  for (const text of texts) if (PRICE.test(text)) problem(`jangan nyebut harga atau promo: "${text.trim()}"`);

  const date = dateOf(spec.folder);
  if (date) {
    const near = (days) => history.filter(({ folder }) => dateOf(folder) && dateOf(folder) <= date && daysBetween(dateOf(folder), date) < days);
    const used = new Set(near(REST_DAYS).flatMap(numbersOf));
    const free = numbers.filter((number) => !(spec.requested ?? []).includes(number));
    const tired = free.filter((number) => used.has(number));
    if (tired.length) problem(`${tired.map((number) => `#${number}`).join(', ')} baru muncul kurang dari ${REST_DAYS} hari lalu`);
    const gone = free.filter((number) => isSoldOut(items[number]));
    if (gone.length) problem(`${gone.map((number) => `#${number}`).join(', ')} stoknya habis`);
    if (near(THEME_DAYS).some((entry) => entry.theme?.trim().toLowerCase() === spec.theme?.trim().toLowerCase())) problem(`tema "${spec.theme}" udah dipakai minggu ini`);
    if (titles.some(budgetOf) && near(THEME_DAYS).some((entry) => entry.format === 'Carousel' && budgetOf(entry.postTitle))) problem('judul dengan budget cuma sekali seminggu, dan minggu ini udah');
  }

  // Judul Isi Tas boleh berulang karena memang serial, yang harus baru itu jawabannya.
  const story = (entry) => JSON.stringify(entry.format === 'Isi Tas' ? [entry.answer, entry.punch] : (entry.title ?? entry.texts?.[0])).toLowerCase();
  if (history.some((entry) => story(entry) === story(spec))) problem(`${spec.format === 'Isi Tas' ? 'jawabannya' : 'judulnya'} sama persis dengan konten sebelumnya`);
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

  if (format === 'Cowok vs cewek') {
    const his = numbers.filter((number) => items[number].category === 'His');
    const bags = numbers.filter((number) => items[number].category === 'Her' && items[number].kind === 'Tas');
    const dirty = numbers.filter((number) => NOT_CLEAN.includes(number));
    if (dirty.length) problems.push(`nomor ${dirty.join(', ')} fotonya masih ada sisa background`);
    if (his.length > 1 || bags.length > 1 || numbers.length > 9) problems.push('Cowok vs cewek cuma nerima satu barang his, satu tas hers, dan paling banyak 7 bawaan hers');
  }
  if (format === 'Chat' && (numbers.length < 2 || numbers.length > 6)) problems.push(`Chat butuh 2 sampai 6 barang, ini ${numbers.length}`);
  if (format === 'Carousel' && (numbers.length < 2 || numbers.length > 27)) problems.push(`Carousel butuh 2 sampai 27 barang, ini ${numbers.length}`);
  if (format === 'Gacha') {
    const fits = Object.entries(GACHA_KINDS).some(([category, kinds]) => {
      const used = numbers.map((number) => kinds.find((kind) => gachaPool(items, category, kind).includes(number)));
      return used.every(Boolean) && new Set(used).size === used.length;
    });
    if (!fits) problems.push('Gacha cuma bisa nerima paling banyak satu atasan, satu bawahan, satu sepatu, dan satu tas (Her) atau aksesori (His) dari kategori yang sama');
  }
  if (format === 'Isi Tas') {
    const bags = numbers.filter((number) => items[number].kind === 'Tas');
    const wrong = numbers.filter((number) => !bags.includes(number) && !fitsInBag(items, number));
    if (wrong.length) problems.push(`nomor ${wrong.join(', ')} nggak cocok keluar dari tas. Isi Tas cuma nerima barang kecil yang fotonya bersih`);
    if (bags.length > 1 || numbers.length - bags.length > 5) problems.push('Isi Tas cuma nerima satu tas dan paling banyak 5 barang');
  }
  if (format === 'Dirombak') {
    const slots = numbers.map((number) => makeoverSlot(items, number));
    const wrong = numbers.filter((_, i) => !slots[i]);
    if (wrong.length) problems.push(`nomor ${wrong.join(', ')} nggak bisa dipakai. Dirombak cuma nerima topi, atasan, bawahan, sepatu, dan aksesori His`);
    if (['Atasan', 'Bawahan', 'Sepatu'].some((slot) => slots.filter((item) => item === slot).length > 2) || ['Topi', 'Aksesori'].some((slot) => slots.filter((item) => item === slot).length > 1)) {
      problems.push('Dirombak paling banyak 2 atasan, 2 bawahan, 2 sepatu, 1 topi, dan 1 aksesori');
    }
  }
  return problems;
}
