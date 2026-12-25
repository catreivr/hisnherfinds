// Hitungan yang dipakai bareng oleh video, slide, dan pemeriksa isi. Tidak boleh ada React di sini.
export const FPS = 30;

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

/** Sama seperti `fit`, tapi pakai lebar huruf asli. Dipakai juga oleh pemeriksa isi supaya teks yang kepanjangan ditolak. */
export function fitSans(lines, { max, width, weight = 800 }) {
  const widest = Math.max(...lines.map((line) => [...line].reduce((sum, char) => sum + (WIDTHS[weight][char.charCodeAt(0) - 32] ?? 70) / 100 - SPACING[weight], 0)), 0.1);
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
    if (i === 2) at = 36;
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
  const duration = cta + 168;
  if (ending === 'typing') for (const [from, to] of LAST_TYPING) typing.push([last.at + from, Math.min(last.at + to, duration)]);
  return { placed, typing, cta, duration };
}

/** Urutan acakan satu baris gacha. Langkahnya dipilih supaya semua barang kebagian tampil. */
export function gachaStep(length, seed) {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const steps = Array.from({ length }, (_, i) => i).filter((step) => step > 1 && step < length - 1 && gcd(step, length) === 1);
  return steps.length ? steps[seed % steps.length] : 1;
}

const FULL = { width: 860, height: 1330 };
const contain = (ratio, width, height) => (ratio > width / height ? { w: width, h: width / ratio } : { w: height * ratio, h: height });
// Miring sedikit supaya terasa ditempel tangan, tapi tetap sama tiap kali dirender.
const tilt = (number) => ((number * 37) % 7) - 3;

// `top` / `bottom` = tepi yang dikunci, supaya atasan dan bawahan selalu ketemu di pinggang.
const SLOTS = {
  Bawahan: { x: 450, top: 377, width: 400, height: 690, label: 'right' },
  Dress: { x: 450, y: 560, width: 440, height: 980, label: 'left' },
  Atasan: { x: 445, bottom: 433, width: 470, height: 430, label: 'left' },
  Sepatu: { x: 475, y: 1195, width: 330, height: 240, label: 'right' },
  Tas: { x: 165, y: 800, width: 310, height: 430, label: 'below' },
};
const EXTRAS = [
  { x: 768, y: 200, width: 170, height: 250, label: 'below' },
  { x: 762, y: 610, width: 190, height: 300, label: 'below' },
];

/** Satu halaman carousel: disusun jadi outfit kalau barangnya cocok, selain itu jadi kotak-kotak. */
export function pageLayout(numbers, items) {
  const kinds = numbers.map((number) => items[number].kind);
  const count = (kind) => kinds.filter((item) => item === kind).length;
  const extras = numbers.filter((number) => !SLOTS[items[number].kind]);
  const dressed = count('Dress') === 1 ? count('Atasan') + count('Bawahan') === 0 : count('Atasan') === 1 && count('Bawahan') === 1;
  const outfit = dressed && count('Sepatu') <= 1 && count('Tas') <= 1 && extras.length <= EXTRAS.length;

  if (outfit) {
    const order = Object.keys(SLOTS);
    const placed = numbers.map((number) => {
      const slot = SLOTS[items[number].kind] ?? EXTRAS[extras.indexOf(number)];
      const { w, h } = contain(items[number].ratio, slot.width, slot.height);
      const y = slot.y ?? (slot.top !== undefined ? slot.top + h / 2 : slot.bottom - h / 2);
      const label =
        slot.label === 'below' ? [slot.x, y + h / 2 + 36]
        : slot.label === 'left' ? [Math.max(60, slot.x - w / 2 - 50), y - h / 2 + 56]
        : [slot.x + w / 2 + 52, y + Math.min(h / 2, 200) - 20];
      return { number, x: slot.x, y, w, h, r: tilt(number) * (h > 500 ? 0.3 : 1), label, order: order.indexOf(items[number].kind) };
    });
    // Bawahan ditaruh dulu supaya ujung atasan menutupi pinggangnya.
    return { kind: 'outfit', placed: placed.sort((a, b) => (a.order < 0 ? 9 : a.order) - (b.order < 0 ? 9 : b.order)) };
  }

  const columns = numbers.length <= 6 ? (numbers.length <= 2 ? 1 : 2) : 3;
  const rows = Math.ceil(numbers.length / columns);
  const cell = { width: FULL.width / columns, height: FULL.height / rows };
  return {
    kind: 'grid',
    placed: numbers.map((number, i) => {
      const row = Math.floor(i / columns);
      const inRow = Math.min(columns, numbers.length - row * columns);
      const x = FULL.width / 2 + ((i % columns) - (inRow - 1) / 2) * cell.width;
      const { w, h } = contain(items[number].ratio, Math.min(cell.width * 0.84, 520), Math.min(cell.height - 110, 520));
      const y = row * cell.height + (cell.height - 60) / 2;
      return { number, x, y, w, h, r: tilt(number), label: [x, y + h / 2 + 36] };
    }),
  };
}

/** Ukuran teks di video Isi Tas dan Dirombak. `min` = batas supaya masih enak dibaca di HP. */
export const HIS_HER_TEXT = {
  head: { max: 116, min: 76, width: 890, weight: 800 },
  note: { max: 70, min: 50, width: 890, weight: 500 },
  line: { max: 104, min: 72, width: 890, weight: 800 },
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
