import { AbsoluteFill, Easing, Img, interpolate, staticFile } from 'remotion';
import { loadFont as loadSerif } from '@remotion/google-fonts/InstrumentSerif';
import { loadFont as loadSans } from '@remotion/google-fonts/BricolageGrotesque';

export const serif = loadSerif('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily;
loadSerif('italic', { weights: ['400'], subsets: ['latin'] });
export const sans = loadSans('normal', { weights: ['500', '800'], subsets: ['latin'] }).fontFamily;

export const INK = '#2a1b17';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

/** Kain binder. Warnanya diganti lewat lapisan warna di atasnya, jadi cukup satu foto kain. */
export const Cloth = ({ tint, opacity = 1 }) => (
  <div style={{ position: 'absolute', inset: 0, isolation: 'isolate', opacity }}>
    <Img src={staticFile('kain.jpg')} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />
    {tint && <div style={{ position: 'absolute', inset: 0, background: tint, mixBlendMode: 'color' }} />}
  </div>
);

/** Satu klip besi: dua lubang di kertas dan kawat yang melingkar ke punggung binder. */
const Ring = ({ y, side }) => (
  <svg width="150" height="70" viewBox="0 0 150 70" style={{ position: 'absolute', top: y - 35, [side]: -62, scale: side === 'right' ? '-1 1' : '1 1' }}>
    <defs>
      <linearGradient id="besi" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f7f3e6" />
        <stop offset="0.45" stopColor="#a39c88" />
        <stop offset="1" stopColor="#5d574a" />
      </linearGradient>
    </defs>
    <circle cx="118" cy="35" r="13" fill="#3a2722" />
    <path d="M118 35 C 92 6, 40 6, 14 30" fill="none" stroke="rgba(30,15,10,.3)" strokeWidth="9" transform="translate(2 8)" />
    <path d="M118 35 C 92 6, 40 6, 14 30" fill="none" stroke="url(#besi)" strokeWidth="9" strokeLinecap="round" />
    <path d="M118 38 C 92 20, 40 20, 14 42" fill="none" stroke="url(#besi)" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

/** Selembar halaman binder. `turn` 0 = rata, 1 = sudah dibalik ke kiri. */
export const Page = ({ children, turn = 0, side = 'left', inset, rings }) => {
  if (turn >= 1) return null;
  return (
    <AbsoluteFill style={{ perspective: 2600, perspectiveOrigin: '50% 45%' }}>
      <div
        style={{
          position: 'absolute',
          ...inset,
          transformOrigin: 'left center',
          transform: `rotateY(${-turn * 112}deg)`,
          backgroundImage: `url(${staticFile('kertas.jpg')})`,
          backgroundSize: 'cover',
          boxShadow: '0 6px 10px rgba(20,8,4,.28), 0 30px 60px rgba(20,8,4,.35)',
        }}
      >
        {children}
        <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${side === 'left' ? 90 : 270}deg, rgba(60,35,25,.2), transparent 9%)` }} />
        <div style={{ position: 'absolute', inset: 0, background: '#2a1b17', opacity: turn * 0.35 }} />
        {rings.map((y) => (
          <Ring key={y} y={y} side={side} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Outfit #71–#76. Posisi dalam kanvas 860 x 1330, urutannya sama dengan urutan nempel. */
const OUTFIT = [
  { n: 71, x: 450, y: 700, w: 372, r: 0, spin: -9, label: [676, 880] },
  { n: 74, x: 450, y: 208, w: 452, r: -1, spin: 12, label: [206, 88] },
  { n: 72, x: 470, y: 1185, w: 318, r: -3, spin: 16, label: [676, 1240] },
  { n: 73, x: 160, y: 800, w: 318, r: -4, spin: -18, label: [150, 1035] },
  { n: 75, x: 772, y: 190, w: 168, r: 4, spin: 22, label: [772, 300] },
  { n: 76, x: 762, y: 610, w: 200, r: -8, spin: -20, label: [772, 716] },
];

export const Flatlay = ({ frame = 9999, start = 0, every = 1, style }) => (
  <div style={{ position: 'absolute', width: 860, height: 1330, ...style }}>
    {OUTFIT.map((item, order) => {
      const t = frame - start - (order < 2 ? 1 - order : order) * every;
      if (t < 0) return null;
      const land = interpolate(t, [0, 9], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
      const wobble = [0, 0.6, -0.4, 0.3][Math.floor(frame / 12 + item.n) % 4];
      return (
        <div key={item.n}>
          <Img
            src={staticFile(`${item.n}.webp`)}
            style={{
              position: 'absolute',
              left: item.x,
              top: item.y,
              width: item.w,
              translate: '-50% -50%',
              scale: String(1.5 - 0.5 * land),
              rotate: `${item.r + (1 - land) * item.spin + wobble}deg`,
              filter: `drop-shadow(0 ${3 + 44 * (1 - land)}px ${5 + 40 * (1 - land)}px rgba(45,22,12,.34))`,
            }}
          />
          {t >= 9 && (
            <div style={{ position: 'absolute', left: item.label[0], top: item.label[1], translate: '-50% -50%', fontFamily: sans, fontWeight: 500, fontSize: 40, color: INK }}>
              ({item.n})
            </div>
          )}
        </div>
      );
    })}
  </div>
);

export const Cover = ({ size, title = ['Kalau tiba-tiba', 'diajak dinner'], style }) => (
  <div style={{ position: 'absolute', fontFamily: serif, fontSize: size, lineHeight: 1.04, letterSpacing: '-.02em', color: INK, textAlign: 'center', ...style }}>
    {title[0]}
    <br />
    <i>{title[1]}</i>
  </div>
);

const CARD = { Her: '#fdf0d3', His: '#dcebf9', Both: '#dff0dc' };

/** Cara cari barangnya: ketik Kode Produk di Shopee, atau nomornya di web. Di bawahnya barang yang muncul. */
export const FindIt = ({ number = 74, name = 'Off Shoulder Top', category = 'Her', code, typed = code ?? String(number), caret = true, found = 1, price, style }) => (
  <div style={{ position: 'absolute', width: 780, display: 'flex', flexDirection: 'column', alignItems: 'center', color: INK, ...style }}>
    <div style={{ fontFamily: serif, fontSize: 104, lineHeight: 1, letterSpacing: '-.02em' }}>{code ? 'Ketik kodenya di' : 'Ketik nomornya di'}</div>
    <div style={{ fontFamily: serif, fontStyle: 'italic', fontSize: 92, lineHeight: 1.25, letterSpacing: '-.02em' }}>{code ? 'pencarian Shopee' : 'hisnherfinds.vercel.app'}</div>
    <div style={{ marginTop: code ? 40 : 50, width: code ? 640 : 560, height: 124, borderRadius: 62, background: '#fff', boxShadow: '0 2px 4px rgba(40,20,10,.12), 0 18px 40px rgba(40,20,10,.18)', display: 'flex', alignItems: 'center', gap: 26, paddingLeft: 42, boxSizing: 'border-box' }}>
      <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round">
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      <span style={{ fontFamily: sans, fontWeight: 500, fontSize: 60 }}>{typed}</span>
      <span style={{ width: 4, height: 62, marginLeft: -18, background: '#a43a26', opacity: caret ? 1 : 0 }} />
    </div>
    <div style={{ marginTop: 44, width: 440, opacity: found, scale: String(0.9 + 0.1 * found) }}>
      <div style={{ position: 'relative', height: code && price ? 322 : 440, borderRadius: 48, background: CARD[category], display: 'grid', placeItems: 'center' }}>
        <Img src={staticFile(`${number}.webp`)} style={{ width: code && price ? 250 : 340, height: code && price ? 250 : 340, objectFit: 'contain' }} />
        <span style={{ position: 'absolute', left: 32, top: 24, fontFamily: sans, fontWeight: 500, fontSize: 36 }}>{number}</span>
      </div>
      <div style={{ fontFamily: sans, fontWeight: 500, fontSize: 40, marginTop: 18, paddingLeft: 12 }}>{name}</div>
      {price && <div style={{ fontFamily: sans, fontSize: 34, marginTop: 4, paddingLeft: 12, whiteSpace: 'nowrap' }}><b style={{ fontWeight: 800 }}>{price}</b>, harga bisa berubah</div>}
    </div>
    {code && (
      <div style={{ marginTop: 34, fontFamily: sans, fontWeight: 500, fontSize: 38, lineHeight: 1.3, textAlign: 'center', letterSpacing: '-.02em' }}>
        Belum ada kodenya? Cari nomornya
        <br />
        di hisnherfinds.vercel.app
      </div>
    )}
  </div>
);
