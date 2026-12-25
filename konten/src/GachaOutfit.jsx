import { AbsoluteFill, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';
import { fit, gachaStep, PALETTES } from './layout.js';

// Tiap baris ganti barang tiap 12 frame, gantian, jadi kombinasinya berubah tiap 3 frame.
// Dengan begitu setiap kali di-pause gambarnya tetap jelas dan layarnya tidak berkedip terlalu cepat.
const HOLD = 12;
const DONE = 348;
const EXTRA = { offset: 9, stop: DONE, box: { left: 596, top: 560, width: 356, height: 500 }, align: 'center bottom', tag: { left: 704, top: 1080 } };
const SLOTS = {
  Bawahan: { offset: 3, stop: 303, box: { left: 130, top: 742, width: 460, height: 540 }, align: 'center top', tag: { left: 64, top: 1010 } },
  Atasan: { offset: 0, stop: 282, box: { left: 110, top: 442, width: 500, height: 385 }, align: 'center bottom', tag: { left: 64, top: 452 } },
  Sepatu: { offset: 6, stop: 324, box: { left: 180, top: 1236, width: 360, height: 262 }, align: 'center', tag: { left: 560, top: 1392 } },
  Tas: EXTRA,
  Aksesori: EXTRA,
};
const TEXT_AT = [0, 141, 282, DONE];

const itemAt = ({ pool, final, offset, stop }, frame, seed) => {
  if (frame >= stop) return { n: final, since: frame - stop, locked: true };
  const turn = Math.floor((frame + offset) / HOLD);
  return { n: pool[(turn * gachaStep(pool.length, seed) + offset + seed) % pool.length], since: (frame + offset) % HOLD, locked: false };
};

/** Barang diacak terus, penonton pause untuk dapat outfit. `rows` diurutkan sesuai SLOTS. */
export const GachaOutfit = ({ texts, rows, palette, seed = 0 }) => {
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
      <div style={{ position: 'absolute', left: 64, top: 168, transformOrigin: '0 50%', scale: String(0.85 + 0.15 * enter), display: 'flex', alignItems: 'center', gap: 30, fontWeight: 800, fontSize: fit([title], { max: 116, width: since === 0 ? 800 : 880, em: 0.5 }), lineHeight: 1, letterSpacing: '-.05em' }}>
        {since === 0 && (
          <span style={{ display: 'flex', gap: 14 }}>
            <i style={{ width: 27, height: 92, borderRadius: 8, background: accent }} />
            <i style={{ width: 27, height: 92, borderRadius: 8, background: accent }} />
          </span>
        )}
        {title}
      </div>
      <div style={{ position: 'absolute', left: 64, top: 318, fontWeight: 500, fontSize: fit([note], { max: 60, width: 880, em: 0.5 }), letterSpacing: '-.025em', color: accent }}>{note}</div>

      {slots.map((row) => {
        const { n, since: age, locked } = itemAt(row, frame, seed);
        const pop = locked ? spring({ frame: age, fps, config: { damping: 9, stiffness: 200 } }) : 1;
        const scale = locked ? interpolate(pop, [0, 1], [1.3, 1]) : age === 0 ? 1.05 : 1;
        return (
          <div key={row.kind}>
            <div style={{ position: 'absolute', ...row.box, scale: String(scale), transformOrigin: row.align }}>
              <Img src={staticFile(`stiker/${n}.webp`)} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: row.align, filter: `drop-shadow(0 8px 10px ${shadow})` }} />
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
