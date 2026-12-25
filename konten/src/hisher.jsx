import { AbsoluteFill, Easing, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadHim } from '@remotion/google-fonts/NanumPenScript';
import { loadFont as loadHer } from '@remotion/google-fonts/CaveatBrush';
import { fit, fitSans, HIS_HER_TEXT, WHO } from './layout.js';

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
  const list = `Nomornya: ${numbers.join(', ')}`;
  return (
    <div style={{ position: 'absolute', left: 48, right: 130, top: 1340, height: 176, borderRadius: 48, background, translate: `0px ${(1 - up) * 700}px`, padding: '0 42px', display: 'flex', flexDirection: 'column', justifyContent: 'center', color: INK }}>
      <div style={{ fontWeight: 800, fontSize: fit([list], { max: 54, width: 800, em: 0.52 }), letterSpacing: '-.03em', lineHeight: 1.2 }}>{list}</div>
      <div style={{ fontWeight: 500, fontSize: 44, letterSpacing: '-.02em', lineHeight: 1.3 }}>Cari di hisnherfinds.vercel.app</div>
    </div>
  );
};

/** Baris dialog di atas layar, dengan nama yang ngomong. Tanpa `who` = judul. */
export const Speech = ({ at, who, rows, shout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = at ? spring({ frame: frame - at, fps, config: { damping: shout ? 8 : 14, stiffness: 230 } }) : 1;
  return (
    <div key={at} style={{ position: 'absolute', left: 64, top: 150, transformOrigin: '0 40%', scale: String(0.82 + 0.18 * pop) }}>
      {who && <span style={{ display: 'inline-block', background: INK, color: COLOR[who], borderRadius: 32, padding: '0 26px', fontWeight: 800, fontSize: 40, lineHeight: '60px', letterSpacing: '-.02em' }}>{WHO[who]}</span>}
      <div style={{ marginTop: who ? 14 : 34, fontWeight: 800, fontSize: fitSans(rows, { ...HIS_HER_TEXT.line, ...(shout && { max: 190 }) }), lineHeight: 1.02, letterSpacing: '-.05em', whiteSpace: 'nowrap' }}>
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
