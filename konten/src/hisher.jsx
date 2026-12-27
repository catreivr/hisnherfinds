import { AbsoluteFill, Easing, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadHim } from '@remotion/google-fonts/NanumPenScript';
import { loadFont as loadHer } from '@remotion/google-fonts/CaveatBrush';
import { fitSans, HIS_HER_TEXT, SAFE, WHO } from './layout.js';

// Biru selalu berarti his, kuning selalu berarti her, sama seperti warna kotak di web.
export const COLOR = { his: '#97c6f5', her: '#fdd24b' };
export const INK = '#1c1719';
// Tulisan tangan: him pakai pulpen biru, her pakai spidol merah.
export const PEN = {
  him: { font: loadHim('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily, color: '#2350c8' },
  her: { font: loadHer('normal', { weights: ['400'], subsets: ['latin'] }).fontFamily, color: '#e2352b' },
};
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
export const ease = (frame, from, to, easing = Easing.inOut(Easing.cubic)) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });

/** Latar biru yang direbut warna kuning, dari kanan (`side`) atau dari bawah. `share` = bagian kuning, 0 sampai 1. */
export const Territory = ({ share, side = false }) => {
  const frame = useCurrentFrame();
  const [length, depth] = side ? [1920, 1080] : [1080, 1920];
  const swell = 26 * Math.max(0, Math.min(1, share * 8, (1 - share) * 8));
  const edge = depth * (1 - share);
  const points = Array.from({ length: 41 }, (_, i) => {
    const along = (length * i) / 40;
    const across = edge + swell * Math.sin(along / 120 + frame / 8) + swell * 0.5 * Math.sin(along / 57 - frame / 11);
    return side ? `${across},${along}` : `${along},${across}`;
  });
  const corners = side ? [`${depth},${length}`, `${depth},0`] : [`${length},${depth}`, `0,${depth}`];
  return (
    <AbsoluteFill style={{ background: COLOR.his }}>
      <svg width="1080" height="1920">
        {share > 0.001 && <polygon points={[...points, ...corners].join(' ')} fill={COLOR.her} />}
      </svg>
    </AbsoluteFill>
  );
};

/** Kecilin isinya, lalu taruh titik `from` di gambar tepat di titik `to` di layar. Dipakai supaya semua barang masuk area aman. */
export const Stage = ({ scale, from, to, children }) => (
  <AbsoluteFill style={{ transformOrigin: '0 0', transform: `translate(${to[0] - from[0] * scale}px, ${to[1] - from[1] * scale}px) scale(${scale})` }}>{children}</AbsoluteFill>
);

/** Stiker barang, dipusatkan di (x, y). `plain` = tanpa tepi putih. */
export const Sticker = ({ n, x, y, width, height, align = 'center', plain = false, style, children }) => (
  <div style={{ position: 'absolute', left: x - width / 2, top: y - height / 2, width, height, ...style }}>
    <Img src={staticFile(plain ? `${n}.webp` : `stiker/${n}.webp`)} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: align, filter: 'drop-shadow(0 8px 10px rgba(40,24,10,.28))' }} />
    {children}
  </div>
);

export const Tag = ({ x, y, size = 46, background = '#fff', scale = 1, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, translate: '-50% -50%', scale: String(scale), background, color: INK, borderRadius: size, padding: `0 ${size * 0.42}px`, minWidth: size * 0.9, textAlign: 'center', fontWeight: 800, fontSize: size, lineHeight: `${size * 1.42}px`, letterSpacing: '-.03em', whiteSpace: 'nowrap' }}>
    {children}
  </div>
);

/** Kartu penutup: nomor barang dan alamat web. */
export const Numbers = ({ numbers, at, background = '#fff' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const up = spring({ frame: frame - at, fps, config: { damping: 16, stiffness: 150 } });
  const list = `Cari ${numbers.join(', ')}`;
  const web = 'di hisnherfinds.vercel.app';
  const width = SAFE.railRight - SAFE.left;
  return (
    <div style={{ position: 'absolute', left: SAFE.left, width, top: SAFE.bottom - 184, height: 180, boxSizing: 'border-box', borderRadius: 48, background, translate: `0px ${(1 - up) * 900}px`, padding: '0 42px', display: 'flex', flexDirection: 'column', justifyContent: 'center', color: INK }}>
      <div style={{ fontWeight: 800, fontSize: fitSans([list], { max: 62, width: width - 84 }), letterSpacing: '-.05em', lineHeight: 1.2, whiteSpace: 'nowrap' }}>{list}</div>
      <div style={{ fontWeight: 500, fontSize: fitSans([web], { max: 50, width: width - 84, weight: 500 }), letterSpacing: '-.03em', lineHeight: 1.3, whiteSpace: 'nowrap' }}>{web}</div>
    </div>
  );
};

/** Baris dialog di atas layar, dengan nama yang ngomong. Tanpa `who` = judul. */
export const Speech = ({ at, who, rows, shout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = at ? spring({ frame: frame - at, fps, config: { damping: shout ? 8 : 14, stiffness: 230 } }) : 1;
  return (
    <div key={at} style={{ position: 'absolute', left: SAFE.left, top: SAFE.top + 8, transformOrigin: '0 40%', scale: String(0.82 + 0.18 * pop) }}>
      {who && <span style={{ display: 'inline-block', background: INK, color: COLOR[who], borderRadius: 32, padding: '0 26px', fontWeight: 800, fontSize: 40, lineHeight: '56px', letterSpacing: '-.02em' }}>{WHO[who]}</span>}
      <div style={{ marginTop: who ? 12 : 0, fontWeight: 800, fontSize: fitSans(rows, { ...HIS_HER_TEXT.line, ...(shout && { max: 190 }) }), lineHeight: 1.02, letterSpacing: '-.05em', whiteSpace: 'nowrap' }}>
        {rows.map((row) => (
          <div key={row}>{row}</div>
        ))}
      </div>
    </div>
  );
};

/** Satu goresan spidol merah yang digambar pelan. `d` = path di dalam induknya. */
export const Stroke = ({ at, d, frames = 5, width = 20 }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  return (
    <svg width="10" height="10" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
      <path d={d} fill="none" stroke={PEN.her.color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - ease(frame, at, at + frames, Easing.out(Easing.quad))} />
    </svg>
  );
};

/** Tulisan tangan yang muncul dari kiri ke kanan. */
export const Write = ({ at, frames = 1, pen, size, style, children }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const done = ease(frame, at, at + frames, Easing.linear);
  return <div style={{ position: 'absolute', fontFamily: PEN[pen].font, color: PEN[pen].color, fontSize: size, lineHeight: 1.1, whiteSpace: 'nowrap', rotate: '-1.5deg', clipPath: `inset(-20% ${100 - 110 * done}% -20% -10%)`, ...style }}>{children}</div>;
};

export const Sound = ({ at, name, volume = 0.7 }) => (
  <Sequence from={at} durationInFrames={24} layout="none">
    <Html5Audio src={staticFile(`suara/${name}.wav`)} volume={volume} />
  </Sequence>
);
