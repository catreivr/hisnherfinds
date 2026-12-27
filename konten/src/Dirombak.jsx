import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';
import { clamp, COLOR, ease, INK, Numbers, Sound, Speech, Stage, Sticker, Tag, Territory } from './hisher.jsx';
import { bodyAt, dirombakTiming, itemBox, wrap } from './layout.js';

const { Atasan, Bawahan, Sepatu, Topi } = bodyAt(570);
const BODY = {
  Bawahan: { ...Bawahan, tag: [775, 1240] },
  Sepatu: { ...Sepatu, tag: [790, 1428] },
  Atasan: { ...Atasan, tag: [838, 700] },
  Topi: { ...Topi, tag: [742, 500] },
  Bros: { x: 634, y: 612, width: 106, height: 103, tag: [826, 594] },
  // Aksesori selain bros, misalnya jam, ditaruh di bawah lengan.
  Samping: { x: 812, y: 1012, width: 110, height: 150, tag: [812, 1124] },
};
const PILE = { Topi: 560, Sepatu: 770, Bawahan: 1010, Atasan: 1290 };
// Topi dilempar lewat bawah supaya tidak menutupi tulisan.
const ARC = { Topi: -70, Sepatu: 150, Bawahan: 130, Atasan: 60 };
const RED = '#e2352b';

/** Coretan spidol: dua goresan silang, digambar satu-satu. */
const Cross = ({ frame, width, height }) => {
  const [w, h] = [Math.min(width, height * 1.1) * 0.42, Math.min(height, width * 1.3) * 0.36];
  const stroke = (from) => ({ pathLength: 1, strokeDasharray: '1 2', strokeDashoffset: 1 - ease(frame, from, from + 5, Easing.out(Easing.quad)), opacity: frame >= from ? 1 : 0 });
  return (
    <svg width={width} height={height} viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      <g fill="none" stroke={RED} strokeWidth="24" strokeLinecap="round">
        <path d={`M${-w} ${-h} C ${-w * 0.3} ${-h * 0.5}, ${w * 0.4} ${h * 0.3}, ${w} ${h}`} {...stroke(0)} />
        <path d={`M${w * 0.95} ${-h * 1.05} C ${w * 0.3} ${-h * 0.2}, ${-w * 0.5} ${h * 0.4}, ${-w * 1.05} ${h * 0.95}`} {...stroke(6)} />
      </g>
    </svg>
  );
};

/** Barang lama: dicoret, dilempar, lalu numpuk di pinggir kiri. */
const Old = ({ n, item, slot, crossAt, outAt }) => {
  const frame = useCurrentFrame();
  const { tag, ...place } = BODY[slot];
  const box = itemBox(item, place);
  const gone = ease(frame, outAt, outAt + 13);
  const size = interpolate(gone, [0, 1], [1, Math.min(185 / box.width, 205 / box.height)]);
  const x = interpolate(gone, [0, 1], [box.x, 128]);
  const y = interpolate(gone, [0, 1], [box.y, PILE[slot]]) - ARC[slot] * Math.sin(Math.PI * gone);
  const hit = interpolate(frame - crossAt, [0, 2, 9], [0, 1, 0], clamp);
  return (
    <>
      <Sticker n={n} {...box} x={x + Math.sin(frame * 2.3) * 9 * hit} y={y} style={{ scale: String(size), rotate: `${-360 * gone + (gone === 1 ? -5 : 0)}deg` }}>
        {frame >= crossAt && <Cross frame={frame - crossAt} width={box.width} height={box.height} />}
      </Sticker>
      {(gone === 0 || gone === 1) && (
        <Tag x={gone ? 128 : tag[0]} y={gone ? PILE[slot] + 100 : tag[1]} size={gone ? 42 : 50}>
          {n}
        </Tag>
      )}
    </>
  );
};

/** Barang baru: masuk dari kanan dan langsung pas di badan. */
const New = ({ n, item, slot, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < at) return null;
  const { tag, ...place } = BODY[slot];
  const enter = spring({ frame: frame - at, fps, config: { damping: 13, stiffness: 170 } });
  return (
    <>
      <Sticker n={n} {...itemBox(item, place)} plain={slot === 'Bros'} style={{ translate: `${(1 - enter) * 1100}px 0px`, rotate: `${(1 - enter) * 16}deg` }} />
      <Tag x={tag[0]} y={tag[1]} size={50} scale={Math.min(1.2, enter)}>
        {n}
      </Tag>
    </>
  );
};

/** Outfit dia dirombak pacarnya. Tiap barang yang diganti, warna her makin naik. `brooch` = aksesorinya dipasang di dada. */
export const Dirombak = ({ title, before, after, brooch, lines, items = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = dirombakTiming();

  const script = [
    { at: 0, rows: title },
    { at: time.his, who: 'his', text: lines.his },
    { at: time.wait, who: 'her', text: lines.wait },
    ...['Topi', 'Sepatu', 'Bawahan', 'Atasan'].map((slot) => ({ at: time.cross[slot], who: 'her', text: lines[slot] })),
    { at: time.more, who: 'her', text: lines.Aksesori },
    { at: time.done, who: 'her', text: lines.done },
    { at: time.again, who: 'his', text: lines.again },
    { at: time.no, who: 'her', text: lines.no, shout: true },
    { at: time.cta, who: 'his', text: lines.close },
  ];
  const { at, who, text, shout, rows = wrap(text, 18) } = script.findLast((entry) => frame >= entry.at);

  const share = [time.cross.Topi, time.new.Sepatu, time.new.Bawahan, time.new.Atasan, time.new.Aksesori].reduce((sum, from, i) => sum + [0.14, 0.18, 0.22, 0.28, 0.2][i] * ease(frame, from + 6, from + 24, Easing.out(Easing.cubic)), 0);
  const cheer = frame < time.done ? 1 : interpolate(spring({ frame: frame - time.done, fps, config: { damping: 8, stiffness: 160 } }), [0, 1], [1.05, 1]);
  const settle = ease(frame, time.cta, time.cta + 16);

  // Topinya diam-diam dipakai lagi, terus dilempar buat kedua kali.
  const back = ease(frame, time.again + 8, time.again + 20) - ease(frame, time.no + 12, time.no + 24);
  const capAgain = frame >= time.again + 8 && frame < time.no + 25;
  const cap = {
    x: interpolate(back, [0, 1], [128, 566]),
    y: interpolate(back, [0, 1], [PILE.Topi, 466]) - ARC.Topi * Math.sin(Math.PI * back),
    size: interpolate(back, [0, 1], [185 / BODY.Topi.width, 1]),
  };

  return (
    <AbsoluteFill style={{ fontFamily: sans, color: INK }}>
      <Territory share={Math.min(1, share)} />

      <Speech at={at} who={who} rows={rows} shout={shout} />

      <Stage scale={(0.9 - 0.14 * settle) * cheer} from={[452, 1505]} to={[490, 1546 - 184 * settle]}>
        <New n={after.Bawahan} item={items[after.Bawahan]} slot="Bawahan" at={time.new.Bawahan} />
        <Old n={before.Bawahan} item={items[before.Bawahan]} slot="Bawahan" crossAt={time.cross.Bawahan} outAt={time.out.Bawahan} />
        <New n={after.Sepatu} item={items[after.Sepatu]} slot="Sepatu" at={time.new.Sepatu} />
        <Old n={before.Sepatu} item={items[before.Sepatu]} slot="Sepatu" crossAt={time.cross.Sepatu} outAt={time.out.Sepatu} />
        <New n={after.Atasan} item={items[after.Atasan]} slot="Atasan" at={time.new.Atasan} />
        <Old n={before.Atasan} item={items[before.Atasan]} slot="Atasan" crossAt={time.cross.Atasan} outAt={time.out.Atasan} />
        <New n={after.Aksesori} item={items[after.Aksesori]} slot={brooch ? 'Bros' : 'Samping'} at={time.new.Aksesori} />
        {capAgain ? (
          <Sticker n={before.Topi} {...BODY.Topi} x={cap.x} y={cap.y} style={{ scale: String(cap.size), rotate: `${-360 * (1 - back)}deg` }}>
            {frame >= time.no && <Cross frame={frame - time.no} width={BODY.Topi.width} height={BODY.Topi.height} />}
          </Sticker>
        ) : (
          <Old n={before.Topi} slot="Topi" crossAt={time.cross.Topi} outAt={time.out.Topi} />
        )}
      </Stage>

      <Numbers numbers={[after.Atasan, after.Aksesori, after.Bawahan, after.Sepatu]} at={time.cta} />

      {[...Object.values(time.cross), time.no].map((from) => (
        <Sound key={from} at={from} name="coret" volume={0.8} />
      ))}
      {[...Object.values(time.out), time.again + 8, time.no + 12].map((from) => (
        <Sound key={from} at={from} name="buang" volume={0.6} />
      ))}
      {Object.values(time.new).map((from) => (
        <Sound key={from} at={from + 5} name="kunci" volume={0.6} />
      ))}
      <Sound at={time.his} name="masuk" volume={0.6} />
      <Sound at={time.wait} name="kirim" volume={0.6} />
      <Sound at={time.done} name="menang" />
      <Sound at={time.again} name="masuk" volume={0.6} />
      <Sound at={time.cta} name="masuk" volume={0.6} />
    </AbsoluteFill>
  );
};
