// Hitungan yang dipakai bareng oleh video, slide, dan pemeriksa isi. Tidak boleh ada React di sini.
export const FPS = 30;

/**
 * Area video 1080 x 1920 yang tidak ketutup TikTok, diukur dari screenshot post asli di iPhone (27 Des 2026).
 * Di sana kolom cari berhenti di 247, tombol kanan mulai di x 899 dan y 924, nama akun mulai di 1728,
 * dan pinggir kiri kanan kepotong 50. Mulai `rail` ke bawah, isinya cuma boleh sampai `railRight`.
 */
export const SAFE = { width: 1080, height: 1920, left: 96, right: 984, top: 256, bottom: 1560, rail: 910, railRight: 885 };
/** Slide 1080 x 1350 tampil utuh dan caption-nya di bawah gambar. Yang nutupin cuma tombol kanan, mulai di x 935 dan y 757. */
export const SAFE_SLIDE = { width: 1080, height: 1350, left: 62, right: 1018, top: 84, bottom: 1266, rail: 745, railRight: 925 };

/** Apakah kotak ini aman semua. */
export const inSafe = ({ left, right, top, bottom }, area = SAFE) => left >= area.left && top >= area.top && bottom <= area.bottom && right <= (bottom > area.rail ? area.railRight : area.right);

export const PALETTES = {
  cokelat: { cloth: null, base: '#2f5fe3', accent: '#ffd95e', ink: '#14183a', shadow: 'rgba(8,14,60,.35)' },
  hijau: { cloth: '#2f5a3c', base: '#0f7350', accent: '#ffd3e2', ink: '#0c2a20', shadow: 'rgba(3,30,20,.4)' },
  biru: { cloth: '#2f4a78', base: '#c93f2b', accent: '#ffe08a', ink: '#3a120c', shadow: 'rgba(60,12,4,.38)' },
  marun: { cloth: '#7a2338', base: '#5b3fc4', accent: '#c9f29b', ink: '#1d1245', shadow: 'rgba(20,8,60,.4)' },
};

const greedy = (words, max) => {
  const lines = [''];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && last.length + 1 + word.length > max) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines;
};

/** Pecah teks jadi baris yang panjangnya seimbang. Baris baru yang ditulis sendiri tetap dihormati. */
export function wrap(text, max = 24) {
  return text.split('\n').flatMap((part) => {
    const words = part.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const count = greedy(words, max).length;
    let width = Math.max(...words.map((word) => word.length));
    while (greedy(words, width).length > count) width++;
    return greedy(words, width);
  });
}

/** Ukuran huruf terbesar yang masih muat. `em` = lebar rata-rata satu huruf dibanding ukurannya. */
export const fit = (lines, { max, width, em }) => Math.min(max, Math.floor(width / (Math.max(...lines.map((line) => line.length), 1) * em)));

// Lebar tiap huruf Bricolage Grotesque dari spasi sampai "~", dalam perseratus ukuran huruf.
const WIDTHS = {
  500: [25,27,32,61,63,95,76,16,31,29,40,52,17,34,20,35,66,32,58,60,60,60,65,49,65,64,21,19,52,52,52,41,95,67,67,67,69,60,58,71,71,28,36,67,51,91,75,72,63,72,66,64,55,72,66,96,65,60,56,32,34,30,55,58,28,57,62,56,62,57,38,59,61,26,27,56,26,91,61,60,62,62,41,54,38,60,55,83,53,59,50,35,26,33,52],
  800: [22,30,38,63,65,99,75,19,33,33,46,53,21,36,25,37,67,36,61,61,64,62,66,52,66,66,26,24,53,53,53,43,100,71,69,69,71,63,60,73,73,30,38,70,51,96,79,73,65,73,69,66,58,73,68,100,72,66,58,33,37,33,59,54,28,60,65,57,65,59,41,61,64,29,29,61,28,96,64,61,65,65,45,55,41,63,59,88,59,61,54,35,28,35,53],
};
const SPACING = { 500: 0.03, 800: 0.05 };

/** Lebar satu baris teks dibanding ukuran hurufnya. */
const textWidth = (line, weight) => [...line].reduce((sum, char) => sum + (WIDTHS[weight][char.charCodeAt(0) - 32] ?? 70) / 100 - SPACING[weight], 0);

/** Sama seperti `fit`, tapi pakai lebar huruf asli. Dipakai juga oleh pemeriksa isi supaya teks yang kepanjangan ditolak. */
export function fitSans(lines, { max, width, weight = 800 }) {
  const widest = Math.max(...lines.map((line) => textWidth(line, weight)), 0.1);
  return Math.min(max, Math.floor(width / (widest * 1.04)));
}

const LAST_TYPING = [[30, 75], [96, 135], [159, 228]];

/** Kapan tiap pesan muncul, dihitung dari berapa lama pesan sebelumnya perlu dibaca. */
// Di data orangnya selalu `his` atau `her`. Di layar: WHO buat nama orang, WHOSE buat kepunyaan.
export const WHO = { his: 'him', her: 'her' };
export const WHOSE = { his: 'his', her: 'hers' };

export function chatTiming({ messages, owner = 'her', ending = 'typing' }) {
  const placed = [];
  const typing = [];
  messages.forEach((message, i) => {
    const lines = message.text ? (message.shout ? [message.text] : wrap(message.text)) : undefined;
    const previous = placed[i - 1];
    let at = -60;
    // Foto yang udah kelihatan dari awal butuh waktu dilihat dulu.
    if (i === 2) at = 36 + 6 * placed.reduce((sum, { photos }) => sum + (photos?.length ?? 0), 0);
    if (i > 2) {
      const same = previous.from === message.from;
      const beforeThat = placed[i - 2];
      let read;
      if (previous.photos) read = same ? 18 : 30 + previous.photos.length * 14;
      else if (previous.shout) read = 48;
      else {
        read = 24 + previous.text.length * 1.1;
        if (same) read *= 0.75;
        if (beforeThat?.photos && beforeThat.from === previous.from) read += Math.max(12, beforeThat.photos.length * 6);
      }
      at = Math.round(previous.at + read + (message.pause ?? 0) * FPS);
      const gap = at - previous.at;
      if (message.from !== owner && gap >= 36) typing.push([at - Math.min(33 + (message.pause ?? 0) * FPS, gap - 10), at]);
    }
    placed.push({ ...message, at, lines });
  });
  const last = placed[placed.length - 1];
  const cta = last.at + Math.max(60, Math.round(20 + (last.text?.length ?? 24) * 1.2));
  const duration = cta + 118;
  if (ending === 'typing') for (const [from, to] of LAST_TYPING) typing.push([last.at + from, Math.min(last.at + to, duration)]);
  return { placed, typing, cta, duration };
}

/** Urutan acakan satu baris gacha. Langkahnya dipilih supaya semua barang kebagian tampil. */
export function gachaStep(length, seed) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const steps = Array.from({ length }, (_, i) => i).filter((step) => step > 1 && step < length - 1 && gcd(step, length) === 1);
  return steps.length ? steps[seed % steps.length] : 1;
}

/** Harga singkat buat slide: Rp188rb atau Rp1,94jt. Null kalau harganya kosong. */
export function priceText(price) {
  if (!price) return null;
  const thousands = Math.round(price / 1000);
  return thousands < 1000 ? `Rp${thousands}rb` : `Rp${String(Math.round(price / 10_000) / 100).replace('.', ',')}jt`;
}

/** Nomor dan harga di slide. Sebaris di bawah barang, atau ditumpuk (`stack`) di sampingnya kalau disusun jadi outfit. */
export const TAG = { number: 42, price: 38, gap: 12, line: 46 };
/** Kotak yang dipakai nomor dan harganya, buat ngecek area aman dan tabrakan. */
export function tagBoxes({ number, label: [x, y], stack }, price) {
  const text = priceText(price);
  const sizes = [textWidth(`(${number})`, 500) * TAG.number * 1.04, text ? textWidth(text, 800) * TAG.price * 1.04 : 0];
  const row = (width, top, align) => {
    const left = x - width * { left: 0, center: 0.5, right: 1 }[align];
    return [left, top - 22, left + width, top + 22];
  };
  if (!stack) return [row(sizes[0] + (text ? TAG.gap + sizes[1] : 0), y, 'center')];
  return [row(sizes[0], y, stack), ...(text ? [row(sizes[1], y + TAG.line, stack)] : [])];
}

const FULL = { width: 860, height: 1330 };
/** Tempat isi halaman carousel di slide. Posisi di bawah ini masih dalam kanvas 860 x 1330, sebelum dikecilin. */
export const PAGE = { left: 196, top: 98, scale: 0.86 };
const contain = (ratio, width, height) => (ratio > width / height ? { w: width, h: width / ratio } : { w: height * ratio, h: height });

// Perkiraan ukuran asli barang dalam cm. Foto tokonya nggak punya skala, jadi tanpa ini jam bisa segede jaket.
const REAL_NAME = [
  [/\b(earrings?|anting|brooch|bros|pin|ring|cincin)\b/i, 6],
  [/\b(watch|jam|bangle|bracelet|gelang|necklace|kalung|lip|powerbank|card|earphones?|deodorant|deodoran|roll on)\b/i, 12],
  [/\b(claw|jedai|brush|sisir|fan|grip|gloves|headphones?|pouch|wash|sabun|soap|shampoo|serum|sunscreen|creatine|flask|botol|bottle)\b/i, 20],
  [/\b(cap|hat|topi|beanie|tumbler|umbrella|payung)\b/i, 27],
];
const REAL_KIND = { Sepatu: 30, Tas: 42, Aksesori: 15, Lainnya: 42 };
/** Besar barang dibanding atasan (1). Bedanya dihalusin supaya barang kecil tetap kelihatan. */
const bulk = ({ name = '', kind }) => Math.min(1, ((REAL_NAME.find(([word]) => word.test(name))?.[1] ?? REAL_KIND[kind] ?? 62) / 62) ** 0.35);

// Panjang badan baju dalam cm, dari kerah sampai ujung bawah. Lengan yang ngegantung lebih rendah nggak dihitung.
const OUTER = /\b(jacket|jaket|outer|blazer|coat|beskap|hoodie|cardigan|parka)\b/i;
const SHORT = /\b(top|tank|crop|cami)\b/i;
const DRAPED = /\b(cape|shawl|poncho|selendang|syal)\b/i;
/** Atasan pendek cuma yang lengannya nggak lewat ujung baju. "Top" yang lengannya panjang biasanya sweater atau kaos biasa. */
const topCm = ({ name = '', category, hem = 0.9 } = {}) => (OUTER.test(name) ? 70 : SHORT.test(name) && hem > 0.93 ? 56 : 62) * (category === 'His' ? 1.06 : 1);
const PANTS_CM = 102;
const WAIST_CM = 35.5;

/**
 * Kotak pas buat satu barang, ukurannya disamain dengan aslinya. `box` = tempatnya, dipusatkan di (x, y).
 * `box.cm` = berapa px buat 1 cm, dipakai barang yang dipasangin ke badan. `box.mass` = besar barang yang bukan baju.
 * `item.hem` = letak ujung baju di foto, `item.clean` = ujungnya jelas, `item.waist` = lebar pinggang di foto. Semua diukur `bodyShape` di photos.mjs.
 */
export function itemBox(item, box) {
  const full = item?.ratio ? contain(item.ratio, box.width, box.height) : { w: box.width, h: box.height };
  let scale = 1;
  let drop = 0;
  if (box.mass && item) scale = (box.mass * bulk(item)) / Math.sqrt(full.w * full.h);
  else if (box.cm && box.wear === 'Atasan') {
    const hem = item?.hem ?? 0.9;
    // Baju yang ujungnya miring atau berselendang dibatasin, supaya nggak dikira pendek banget lalu kegedean.
    const body = item?.clean && !DRAPED.test(item.name) ? hem : Math.max(hem, 0.82);
    scale = (topCm(item) * box.cm) / body / full.h;
    drop = (1 - hem) * full.h * Math.min(1, scale);
  } else if (box.cm && item?.waist && full.h / (full.w * item.waist) < 2.2) {
    // Rok dan celana pendek patokannya pinggang. Yang panjang dibiarin sepanjang kaki.
    scale = (WAIST_CM * box.cm) / (full.w * item.waist);
  }
  const [width, height] = [full.w * Math.min(1, scale), full.h * Math.min(1, scale)];
  const edge = (box.height - height) / 2;
  return { ...box, width, height, y: box.y + (box.align === 'center bottom' ? edge + drop : box.align === 'center top' ? -edge : 0) };
}

/** Tempat atasan dan bawahan di badan. `hem` = letak ujung baju. Pinggang celana masuk 8 cm ke dalam baju. */
export const wearAt = ({ x, hem, cm, width }) => ({
  Atasan: { x, y: hem - 50 * cm, width, height: 100 * cm, align: 'center bottom', wear: 'Atasan', cm },
  Bawahan: { x, y: hem + (PANTS_CM / 2 - 8) * cm, width, height: PANTS_CM * cm, align: 'center top', wear: 'Bawahan', cm },
});

/** Badan buat Dirombak dan His jadi hers, `x` = tengah badan. */
export const bodyAt = (x) => ({
  ...wearAt({ x, hem: 865, cm: 5.4, width: 470 }),
  Sepatu: { x, y: 1426, width: 290, height: 138, mass: 235 },
  // Di atas kerah, soalnya di situ kepalanya.
  Topi: { x, y: 476, width: 190, height: 132 },
});
// Miring sedikit supaya terasa ditempel tangan, tapi tetap sama tiap kali dirender.
const tilt = (number) => ((number * 37) % 7) - 3;

const WORN = wearAt({ x: 430, hem: 502, cm: 6.5, width: 560 });
const SLOTS = {
  Bawahan: { ...WORN.Bawahan, label: 'right' },
  Dress: { x: 450, y: 560, width: 440, height: 980, label: 'left' },
  Atasan: { ...WORN.Atasan, label: 'left' },
  Sepatu: { x: 455, y: 1205, width: 330, height: 220, mass: 260, label: 'right' },
  Tas: { x: 165, y: 800, width: 280, height: 360, label: 'below' },
};
const EXTRAS = [
  { x: 782, y: 200, width: 136, height: 250, mass: 205, label: 'below' },
  { x: 775, y: 640, width: 150, height: 250, mass: 205, label: 'below' },
];

// Satu bawahan di tengah, delapan atasan mengelilinginya: tiga di kiri, tiga di kanan, satu di atas, satu di bawah.
const AROUND = [[146, 205], [430, 154], [714, 205], [146, 640], [714, 640], [146, 1075], [430, 1138], [714, 1075]];
const PANTS = { x: 430, y: 652, width: 296, height: 520 };

/** Warna Carousel harian. Sengaja satu, supaya orang langsung ngenalin akunnya dari cover. */
export const CAROUSEL_PALETTE = 'marun';
/** Wangi nggak kelihatan dari botolnya, jadi parfum selalu perlu dijelasin. */
export const isPerfume = ({ name = '' }) => /\b(perfumes?|parfum|cologne|body mist)\b/i.test(name);

// Layout parfum: outfit di kiri, botolnya besar di kanan, aksesorinya di bawah botol. Bagian atas buat tulisan wanginya.
const SCENT_WORN = wearAt({ x: 290, hem: 640, cm: 5.2, width: 460 });
const SCENT_SLOTS = {
  Bawahan: { ...SCENT_WORN.Bawahan, label: 'right' },
  Atasan: { ...SCENT_WORN.Atasan, label: 'left' },
  Sepatu: { x: 300, y: 1212, width: 270, height: 170, mass: 205, label: 'right' },
  parfum: { x: 660, y: 500, width: 270, height: 470, label: 'below' },
  lain: { x: 660, y: 1004, width: 250, height: 240, mass: 250, label: 'below' },
};

/** Satu halaman layout parfum: satu parfum dengan outfit yang cocok. Kanvasnya sama dengan `pageLayout`. */
export function scentLayout(numbers, items) {
  const order = Object.keys(SCENT_SLOTS);
  const slotOf = (number) => (isPerfume(items[number]) ? 'parfum' : SCENT_SLOTS[items[number].kind] ? items[number].kind : 'lain');
  const placed = numbers.map((number) => {
    const slot = SCENT_SLOTS[slotOf(number)];
    const { width: w, height: h, y } = itemBox(items[number], slot);
    const [label, stack] =
      slot.label === 'below' ? [[slot.x, y + h / 2 + 36]]
      : slot.label === 'left' ? [[Math.max(122, slot.x - w / 2 - 8), y - h / 2 + 50], 'right']
      // Nomor celana di sela antara botol dan aksesori, supaya celana selebar apa pun nggak bikin nomornya nabrak.
      : [[slot.x + w / 2 + 14, slot.wear ? 815 : y - 7], 'left'];
    return { number, x: slot.x, y, w, h, r: tilt(number) * (h > 440 ? 0.3 : 1), label, stack };
  });
  // Bawahan ditaruh dulu supaya ujung atasan menutupi pinggangnya.
  return { kind: 'parfum', placed: placed.sort((a, b) => order.indexOf(slotOf(a.number)) - order.indexOf(slotOf(b.number))) };
}

/** Lebar dan tinggi label Kode Produk di halaman barang. */
export const CODE = { width: 316, height: 58, gap: 60 };
/** Dua baris penjelasan di bawah nomor, misalnya wangi parfum. Di bawah `min` teksnya kekecilan buat dibaca di HP. */
export const NOTE = { width: 400, max: 36, min: 30, line: 42, gap: 84 };
/** Ukuran huruf penjelasan yang muat buat semua barang di satu halaman. */
export const noteSize = (notes) => Math.min(fitSans(notes.map(([kind]) => kind), { max: NOTE.max, width: NOTE.width }), fitSans(notes.map(([, detail]) => detail), { max: NOTE.max, width: NOTE.width, weight: 500 }));

/**
 * Satu halaman carousel: disusun jadi outfit kalau barangnya cocok, selain itu jadi kotak-kotak.
 * `grid` = selalu kotak-kotak, buat Carousel satu kategori. `codes` = sisain tempat buat Kode Produk di bawah nomornya.
 * `notes` = penjelasan dua baris per nomor. Cuma baris yang ada penjelasannya yang dikasih tempat tambahan.
 */
export function pageLayout(numbers, items, { grid = false, codes = false, notes = {} } = {}) {
  const kinds = numbers.map((number) => items[number].kind);
  const count = (kind) => kinds.filter((item) => item === kind).length;
  const extras = numbers.filter((number) => !SLOTS[items[number].kind]);
  const dressed = count('Dress') === 1 ? count('Atasan') + count('Bawahan') === 0 : count('Atasan') === 1 && count('Bawahan') === 1;
  const outfit = !grid && dressed && count('Sepatu') <= 1 && count('Tas') <= 1 && extras.length <= EXTRAS.length;

  if (outfit) {
    const order = Object.keys(SLOTS);
    const placed = numbers.map((number) => {
      const slot = SLOTS[items[number].kind] ?? EXTRAS[extras.indexOf(number)];
      const { width: w, height: h, y } = itemBox(items[number], slot);
      // Celana pendek yang lebar nomornya di bawah, supaya nggak nabrak nomor barang kecil di kanannya.
      const [label, stack] =
        slot.label === 'below' || (slot.wear === 'Bawahan' && h < 500 && slot.x + w / 2 > 638) ? [[Math.min(slot.x, 766), y + h / 2 + 36], 'center']
        : slot.label === 'left' ? [[Math.max(124, slot.x - w / 2 - 8), y - h / 2 + 56], 'right']
        : [[Math.min(slot.x + w / 2 + 14, 704), slot.wear ? y + Math.min(h / 2, 200) - 20 : y - TAG.line / 2], 'left'];
      return { number, x: slot.x, y, w, h, r: tilt(number) * (h > 500 ? 0.3 : 1), label, stack, order: order.indexOf(items[number].kind) };
    });
    // Bawahan ditaruh dulu supaya ujung atasan menutupi pinggangnya.
    return { kind: 'outfit', placed: placed.sort((a, b) => (a.order < 0 ? 9 : a.order) - (b.order < 0 ? 9 : b.order)) };
  }

  if (!grid && count('Bawahan') === 1 && count('Atasan') === AROUND.length && numbers.length === AROUND.length + 1) {
    const pants = numbers.find((number) => items[number].kind === 'Bawahan');
    const tops = numbers.filter((number) => number !== pants);
    const place = (number, box) => {
      const { width: w, height: h } = itemBox(items[number], box);
      return { number, x: box.x, y: box.y, w, h, r: number === pants ? 0 : tilt(number), label: [box.x, box.y + h / 2 + 36] };
    };
    return { kind: 'around', placed: [place(pants, PANTS), ...tops.map((number, i) => place(number, { x: AROUND[i][0], y: AROUND[i][1], width: 262, height: 300, wear: 'Atasan', cm: 4.3 }))] };
  }

  const columns = numbers.length <= 6 ? (numbers.length <= 2 ? 1 : 2) : 3;
  const width = FULL.width / columns;
  const biggest = Math.max(...numbers.map((number) => bulk(items[number])));
  const size = (number) => bulk(items[number]) / biggest;
  // Baris yang isinya baju dapat tempat lebih tinggi daripada baris barang kecil.
  const rows = Array.from({ length: Math.ceil(numbers.length / columns) }, (_, i) => numbers.slice(i * columns, (i + 1) * columns));
  const shares = rows.map((row) => Math.max(...row.map(size)));
  const noted = rows.map((row) => (row.some((number) => notes[number]) ? NOTE.gap : 0));
  const foots = noted.map((gap) => 60 + (codes ? CODE.gap : 0) + gap);
  const free = FULL.height - noted.reduce((sum, gap) => sum + gap, 0);
  const heights = shares.map((share, r) => (free * share) / shares.reduce((sum, value) => sum + value, 0) + noted[r]);
  // Di satu baris, barang yang aslinya lebih besar dapat kolom lebih lebar. Kalau ada kode atau penjelasannya, kolomnya sama lebar supaya teksnya muat.
  const cells = rows.map((row, r) => row.map((number) => (codes || noted[r] ? width : (row.length * width * size(number)) / row.reduce((sum, other) => sum + size(other), 0))));
  // Tiga kolom dibikin lebih sempit supaya kolom kanannya nggak kena tombol like.
  const wide = (cell) => Math.min(cell * (columns > 2 ? 0.88 : 0.93), 520);
  const side = Math.min(wide(Math.max(...cells.flat())), Math.max(...heights.map((height, r) => height - foots[r])) - 50);
  return {
    kind: 'grid',
    placed: rows.flatMap((row, r) =>
      row.map((number, i) => {
        const before = cells[r].slice(0, i).reduce((sum, value) => sum + value, 0);
        const x = (FULL.width - row.length * width) / 2 + before + cells[r][i] / 2;
        const room = { width: wide(cells[r][i]), height: Math.min(heights[r] - foots[r] - 50, 520) };
        const full = contain(items[number].ratio, room.width, room.height);
        const scale = Math.min(1, (side * size(number)) / Math.sqrt(full.w * full.h), (side * 1.05 * size(number)) / Math.max(full.w, full.h));
        const [w, h] = [full.w * scale, full.h * scale];
        const y = heights.slice(0, r).reduce((sum, value) => sum + value, 0) + (heights[r] - foots[r]) / 2;
        return { number, x, y, w, h, r: tilt(number), label: [x, y + h / 2 + 36] };
      }),
    ),
  };
}

/** Ukuran teks di video Isi Tas dan Dirombak. `min` = batas supaya masih enak dibaca di HP. */
export const HIS_HER_TEXT = {
  head: { max: 116, min: 75, width: 888, weight: 800 },
  note: { max: 70, min: 49, width: 888, weight: 500 },
  line: { max: 104, min: 71, width: 888, weight: 800 },
};

/** Isi tas: kapan tiap barang keluar, hitung mundur, lalu jawabannya. */
export function isiTasTiming(count) {
  const itemAt = (i) => 40 + i * 54;
  const ask = itemAt(count) + 6;
  const countEvery = 22;
  const reveal = ask + countEvery * 3;
  const punchAt = reveal + 84;
  const cta = punchAt + 58;
  return { itemAt, ask, countEvery, reveal, punchAt, cta, duration: cta + 108 };
}

/** Dirombak: kapan tiap barang dicoret, dilempar, dan diganti. */
export function dirombakTiming() {
  return {
    his: 46,
    wait: 78,
    cross: { Topi: 104, Sepatu: 152, Bawahan: 224, Atasan: 282 },
    out: { Topi: 124, Sepatu: 188, Bawahan: 246, Atasan: 306 },
    new: { Sepatu: 194, Bawahan: 252, Atasan: 312, Aksesori: 350 },
    more: 342,
    done: 384,
    again: 440,
    no: 482,
    cta: 522,
    duration: 630,
  };
}

/** Ulangan: tiap soal dibaca, dijawab him, lalu dikoreksi her. Makin ke bawah makin cepat. */
export function ulanganTiming(questions) {
  let at = 42;
  const items = questions.map(({ answer, name, reply }, i) => {
    const write = at + Math.max(8, 14 - i * 2);
    const writing = Math.round(answer.length * 1.5);
    const mark = write + writing + Math.max(9, 15 - i * 2);
    const fix = mark + 11;
    const fixing = Math.round(name.length * 1.3);
    const replyAt = fix + fixing + 16;
    const replying = Math.round((reply ?? '').length * 1.3);
    const time = { at, write, writing, mark, fix, fixing, reply: replyAt, replying };
    at = (reply ? replyAt + replying + 28 : fix + fixing + 18) + 12;
    return time;
  });
  const up = at + 2;
  const score = up + 20;
  const verdict = score + 26;
  const cta = verdict + 38;
  return { items, up, score, verdict, cta, duration: cta + 112 };
}

/** His jadi hers: tiap barang makin cepat dipinjam, lalu semuanya muncul sebagai satu outfit. */
export function hisHersTiming(count) {
  let at = 0;
  const beats = Array.from({ length: count }, (_, i) => {
    const say = at + (i ? 5 : 44);
    const edit = say + Math.max(20, 32 - i * 4);
    const beat = { at, say, edit, end: edit + Math.max(34, 44 - i * 3) };
    at = beat.end;
    return beat;
  });
  const dropAt = (i) => at + 5 + i * 7;
  const ask = dropAt(count) + 44;
  const deny = ask + 44;
  const cta = deny + 62;
  return { beats, reveal: at, dropAt, ask, deny, cta, duration: cta + 112 };
}

/** Cowok vs cewek: kapan tiap barang keluar dari tas hers, dikemas lagi, lalu dibawain him. */
export function cowokCewekTiming(count) {
  const itemAt = [];
  // Situasinya ditahan 1,7 detik dulu, karena itu dasar leluconnya.
  let at = 50;
  for (let i = 0; i < count; i++) {
    itemAt.push(at);
    at += 28;
  }
  const who = at + 8;
  const him = who + 50;
  const cta = him + 66;
  return { itemAt, who, him, cta, duration: cta + 110 };
}

/** Tempat barang di Cowok vs cewek. `list` = kotak di bawah garis, `grid` = semua barang di akhir. Tempat tas dan labelnya udah disisain. */
export function cowokCewekLayout(count) {
  const columns = [227, 490, 753];
  const spots = (top, height, down) => Array.from({ length: 9 }, (_, i) => ({ x: columns[i % 3], y: top + Math.floor(i / 3) * height + down, size: 1 }));
  const list = spots(722, 279, 112);
  const grid = spots(486, 292, 118).map((spot, i) => (i === 0 ? { ...spot, size: 0.85 } : i === count + 1 ? { ...spot, size: 0.44 } : spot));
  return {
    split: { start: 0.5, list: 1 - 706 / 1920 },
    label: { start: { his: 580, hers: 1070 }, list: { his: 598, hers: 846 } },
    cell: { width: 240, height: 212, mass: 200 },
    hisBox: { width: 236, height: 215 },
    bagBox: { width: 560, height: 470 },
    his: { start: { x: 610, y: 690, size: 1.6 }, list: { x: 490, y: 572, size: 0.72 }, wait: { x: 200, y: 596, size: 0.8 }, carry: { x: 200, y: 1030, size: 0.8 } },
    bag: { start: { x: 600, y: 1268, size: 0.9 }, list: { ...list[7], size: 0.42 }, carry: { x: 588, y: 890, size: 1.25 } },
    list: [1, 2, 3, 4, 5, 6, 8].slice(0, count).map((i) => list[i]),
    grid,
  };
}
