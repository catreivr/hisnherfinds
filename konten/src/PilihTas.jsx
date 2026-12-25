import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';

const INK = '#1c1719';
const BAGS = {
  73: { color: '#f8d77e', text: 'Suede cokelat', width: 430 },
  70: { color: '#b5d5ef', text: 'Hitam polos', width: 430 },
};
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

// Tas mana yang tampil mulai frame ke berapa. Potongan cepat di tengah dibuat untuk ngikutin beat.
const CUTS = [
  [45, 73],
  [102, 70],
  [156, 73],
  [168, 70],
  [180, 73],
  [192, 70],
];
const SPLIT = 207;

const Headline = ({ children, style }) => (
  <div style={{ position: 'absolute', left: 72, top: 176, fontFamily: sans, fontWeight: 800, fontSize: 142, lineHeight: 0.93, letterSpacing: '-.045em', color: INK, ...style }}>{children}</div>
);

const Outfit = () => (
  <>
    <Img src={staticFile('71.webp')} style={{ position: 'absolute', left: 118, top: 800, width: 340 }} />
    <Img src={staticFile('74.webp')} style={{ position: 'absolute', left: 78, top: 520, width: 420 }} />
    <Img src={staticFile('72.webp')} style={{ position: 'absolute', left: 376, top: 1282, width: 270 }} />
  </>
);

/** Bayangan dua tas di frame pembuka, biar penasaran. */
const Teaser = () => (
  <>
    <Img src={staticFile('73.webp')} style={{ position: 'absolute', left: 560, top: 470, width: 350, filter: 'brightness(0) opacity(.12)' }} />
    <Img src={staticFile('70.webp')} style={{ position: 'absolute', left: 590, top: 960, width: 300, filter: 'brightness(0) opacity(.12)' }} />
  </>
);

const Bag = ({ n, since, quick }) => {
  const { fps } = useVideoConfig();
  const bag = BAGS[n];
  const drop = spring({ frame: since, fps, config: { damping: quick ? 30 : 11, stiffness: quick ? 400 : 130 } });
  return (
    <>
      <div style={{ position: 'absolute', left: 520, top: 1018, fontFamily: sans, fontWeight: 800, fontSize: 320, lineHeight: 0.8, letterSpacing: '-.06em', color: INK }}>{n}</div>
      <Img
        src={staticFile(`${n}.webp`)}
        style={{
          position: 'absolute',
          left: 520,
          bottom: 1920 - 1010,
          width: bag.width,
          transformOrigin: '50% 0%',
          translate: `0px ${interpolate(drop, [0, 1], [quick ? -60 : -1100, 0])}px`,
          rotate: `${interpolate(drop, [0, 1], [quick ? 4 : 14, 0])}deg`,
        }}
      />
    </>
  );
};

const Side = ({ n, left, delay, frame }) => {
  const { fps } = useVideoConfig();
  const slide = spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 160, overshootClamping: true } });
  const nod = Math.sin((frame - delay) / 7) * 2.2 * interpolate(frame - delay, [12, 24], [0, 1], clamp);
  return (
    <div style={{ position: 'absolute', top: 0, bottom: 0, left: left ? 0 : 540, width: 540, background: BAGS[n].color, translate: `${(1 - slide) * (left ? -540 : 540)}px 0px` }}>
      <Img src={staticFile(`${n}.webp`)} style={{ position: 'absolute', left: left ? 66 : 28, bottom: 1920 - 1090, width: 384, transformOrigin: '50% 0%', rotate: `${left ? nod : -nod}deg` }} />
      <div style={{ position: 'absolute', left: left ? 66 : 28, top: 1130, fontFamily: sans, fontWeight: 800, fontSize: 310, lineHeight: 0.8, letterSpacing: '-.06em', color: INK }}>{n}</div>
    </div>
  );
};

/** Video 2: satu outfit, tasnya diganti-ganti, lalu penonton disuruh pilih. */
export const PilihTas = () => {
  const frame = useCurrentFrame();
  const active = CUTS.findLastIndex(([at]) => frame >= at);
  const [at, n] = CUTS[active] ?? [0, null];
  const previous = active > 0 ? BAGS[CUTS[active - 1][1]].color : '#ffffff';
  const quick = active >= 2;
  const wipe = quick ? 1 : interpolate(frame - at, [0, 11], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  return (
    <AbsoluteFill style={{ background: n ? previous : '#ffffff' }}>
      {n && <AbsoluteFill style={{ background: BAGS[n].color, clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)` }} />}
      <Outfit />
      {n && <Bag n={n} since={frame - at} quick={quick} />}
      {!n && (
        <>
          <Teaser />
          <Headline>
            Satu outfit,
            <br />
            dua tas
          </Headline>
        </>
      )}
      {n && !quick && <Headline>{BAGS[n].text.split(' ').map((word) => <div key={word}>{word}</div>)}</Headline>}
      {quick && <Headline>Pilih mana?</Headline>}
      {frame >= SPLIT && (
        <>
          <Side n={73} left delay={SPLIT} frame={frame} />
          <Side n={70} delay={SPLIT + 3} frame={frame} />
          <Headline>Pilih mana?</Headline>
          <div style={{ position: 'absolute', left: 72, top: 330, fontFamily: sans, fontWeight: 500, fontSize: 60, letterSpacing: '-.02em', color: INK, opacity: interpolate(frame, [SPLIT + 14, SPLIT + 22], [0, 1], clamp) }}>
            Tulis nomornya di komen
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
