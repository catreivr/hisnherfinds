import { AbsoluteFill, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';
import { fit, gachaStep, itemBox, PALETTES, SAFE, wearAt } from './layout.js';

// Tiap baris ganti barang tiap 12 frame, gantian, jadi kombinasinya berubah tiap 3 frame.
// Dengan begitu setiap kali di-pause gambarnya tetap jelas dan layarnya tidak berkedip terlalu cepat.
const HOLD = 12;
const DONE = 348;
// Ukurannya ngikutin badan orang, dan tas digantung setinggi pinggul.
const { Atasan, Bawahan } = wearAt({ x: 390, hem: 908, cm: 5.5, width: 476 });
const EXTRA = { offset: 9, stop: DONE, box: { x: 765, y: 934, width: 226, height: 292, align: 'center bottom' }, tag: { left: 713, top: 1098 } };
const SLOTS = {
  Bawahan: { offset: 3, stop: 303, box: Bawahan, tag: { left: SAFE.left, top: 1078 } },
  Atasan: { offset: 0, stop: 282, box: Atasan, tag: { left: SAFE.left, top: 510 } },
  Sepatu: { offset: 6, stop: 324, box: { x: 390, y: 1455, width: 300, height: 190, mass: 220 }, tag: { left: 590, top: 1444 } },
  Tas: EXTRA,
  Aksesori: { ...EXTRA, box: { ...EXTRA.box, mass: 253 } },
};
const TEXT_AT = [0, 141, 282, DONE];

const itemAt = ({ pool, final, offset, stop }, frame, seed) => {
  if (frame >= stop) return { n: final, since: frame - stop, locked: true };
  const turn = Math.floor((frame + offset) / HOLD);
  return { n: pool[(turn * gachaStep(pool.length, seed) + offset + seed) % pool.length], since: (frame + offset) % HOLD, locked: false };
};

/** Barang diacak terus, penonton pause untuk dapat outfit. `rows` diurutkan sesuai SLOTS. */
export const GachaOutfit = ({ texts, rows, items, palette, seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phase = TEXT_AT.findLastIndex((at) => frame >= at);
  const since = TEXT_AT[phase];
  const [title, note] = texts[phase];
  const { base, accent, ink, shadow } = PALETTES[palette];
  const slots = rows.map((row) => ({ ...row, ...SLOTS[row.kind] })).sort((a, b) => Object.keys(SLOTS).indexOf(a.kind) - Object.keys(SLOTS).indexOf(b.kind));
  const enter = since === 0 ? 1 : spring({ frame: frame - since, fps, config: { damping: 14, stiffness: 220 } });

  return (
    <AbsoluteFill style={{ background: base, fontFamily: sans, color: '#fff' }}>
      <div style={{ position: 'absolute', left: SAFE.left, top: SAFE.top + 8, transformOrigin: '0 50%', scale: String(0.85 + 0.15 * enter), display: 'flex', alignItems: 'center', gap: 28, fontWeight: 800, fontSize: fit([title], { max: 116, width: since === 0 ? 776 : 888, em: 0.54 }), lineHeight: 1, letterSpacing: '-.05em' }}>
        {since === 0 && (
          <span style={{ display: 'flex', gap: 14 }}>
            <i style={{ width: 25, height: 84, borderRadius: 8, background: accent }} />
            <i style={{ width: 25, height: 84, borderRadius: 8, background: accent }} />
          </span>
        )}
        {title}
      </div>
      <div style={{ position: 'absolute', left: SAFE.left, top: SAFE.top + 146, fontWeight: 500, fontSize: fit([note], { max: 60, width: 888, em: 0.5 }), letterSpacing: '-.025em', color: accent }}>{note}</div>

      {slots.map((row) => {
        const { n, since: age, locked } = itemAt(row, frame, seed);
        const pop = locked ? spring({ frame: age, fps, config: { damping: 9, stiffness: 200 } }) : 1;
        const scale = locked ? interpolate(pop, [0, 1], [1.3, 1]) : age === 0 ? 1.05 : 1;
        const { x, y, width, height, align = 'center' } = itemBox(items?.[n], row.box);
        return (
          <div key={row.kind}>
            <div style={{ position: 'absolute', left: x - width / 2, top: y - height / 2, width, height, scale: String(scale), transformOrigin: align }}>
              <Img src={staticFile(`stiker/${n}.webp`)} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: align, filter: `drop-shadow(0 8px 10px ${shadow})` }} />
            </div>
            <div style={{ position: 'absolute', ...row.tag, minWidth: 104, height: 72, boxSizing: 'border-box', padding: '0 22px', borderRadius: 36, background: locked ? '#fff' : accent, color: ink, fontWeight: 800, fontSize: 50, lineHeight: '70px', textAlign: 'center', letterSpacing: '-.03em', scale: String(locked ? interpolate(pop, [0, 1], [1.5, 1]) : 1) }}>
              {n}
            </div>
          </div>
        );
      })}

      {Array.from({ length: 47 }, (_, i) => (
        <Sequence key={i} from={i * 6} durationInFrames={5} layout="none">
          <Html5Audio src={staticFile('suara/klik.wav')} volume={0.25} />
        </Sequence>
      ))}
      {slots.map((row) => (
        <Sequence key={row.kind} from={row.stop} durationInFrames={24} layout="none">
          <Html5Audio src={staticFile(row.stop === DONE ? 'suara/menang.wav' : 'suara/kunci.wav')} volume={0.7} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
