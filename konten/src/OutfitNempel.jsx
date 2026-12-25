import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { Cloth, Cover, FindIt, Flatlay, Page } from './binder.jsx';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) };
const sheet = { inset: { left: 62, right: 34, top: 96, bottom: 96 }, rings: [230, 864, 1498] };

/** Video 1: barang ditempel satu-satu di halaman binder, gaya stop-motion. */
export const OutfitNempel = () => {
  // Gerak ditahan tiap 3 frame (10 gambar per detik) supaya terasa stop-motion.
  const real = useCurrentFrame();
  const frame = real - (real % 3);

  return (
    <AbsoluteFill>
      <Cloth />
      <Page {...sheet}>
        <FindIt
          style={{ left: 102, top: 210 }}
          typed={frame < 276 ? '' : frame < 285 ? '7' : '74'}
          caret={frame % 18 < 12}
          found={interpolate(frame, [291, 300], [0, 1], clamp)}
        />
      </Page>
      <Page {...sheet} turn={interpolate(frame, [243, 264], [0, 1], clamp)}>
        <Flatlay frame={frame} start={69} every={18} style={{ left: 62, top: 92 }} />
      </Page>
      <Page {...sheet} turn={interpolate(frame, [45, 66], [0, 1], clamp)}>
        <Cover size={158} style={{ left: 40, right: 0, top: 620 }} />
      </Page>
    </AbsoluteFill>
  );
};
