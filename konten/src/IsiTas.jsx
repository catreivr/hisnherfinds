import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';
import { clamp, COLOR, ease, INK, Numbers, Sound, Stage, Sticker, Tag, Territory } from './hisher.jsx';
import { fitSans, HIS_HER_TEXT, isiTasTiming, itemBox, SAFE, WHOSE } from './layout.js';

const BAG = { x: 470, y: 1236, width: 470, height: 490 };
const HERO = { x: 470, y: 745, width: 400, height: 400, mass: 420 };
// Barang terakhir tetap di tengah, yang lain minggir ke samping tas.
const SIDES = [{ x: 146, y: 800 }, { x: 794, y: 800 }, { x: 146, y: 1190 }, { x: 794, y: 1190 }];
const SMALL = 0.62;

const Item = ({ item, i, at, last, namedAt, owner }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame - at;
  if (t < 0) return null;
  const out = spring({ frame: t, fps, config: { damping: 13, stiffness: 130 } });
  const aside = last ? 0 : ease(t, 38, 52);
  const spot = SIDES[i] ?? HERO;
  const { width, height } = itemBox(item, HERO);
  const size = interpolate(out, [0, 1], [0.25, 1]) * interpolate(aside, [0, 1], [1, SMALL]);
  const x = interpolate(aside, [0, 1], [interpolate(out, [0, 1], [BAG.x, HERO.x]), spot.x]);
  const y = interpolate(aside, [0, 1], [interpolate(out, [0, 1], [BAG.y - 60, HERO.y]), spot.y]) + 5 * Math.sin(frame / 14 + i * 2);
  const turn = (1 - Math.min(1, out)) * (i % 2 ? 70 : -70) + [-5, 5, 4, -5, 3][i % 5];
  const named = frame >= namedAt;
  const stamp = named ? interpolate(spring({ frame: frame - namedAt, fps, config: { damping: 11, stiffness: 210 } }), [0, 1], [1.5, 1]) : Math.min(1, out);
  return (
    <>
      <Sticker n={item.n} width={width} height={height} x={x} y={y} style={{ scale: String(size), rotate: `${turn}deg` }} />
      <Tag x={x} y={y + (height / 2) * size + 16} size={interpolate(aside, [0, 1], [60, 50])} scale={stamp} background={named && item.of !== owner ? COLOR[item.of] : '#fff'}>
        {named ? `${item.n} ${WHOSE[item.of]}` : item.n}
      </Tag>
    </>
  );
};

/** Isi tas keluar satu-satu, penonton nebak pemiliknya. Latar his dan her saling dorong sesuai petunjuknya, lalu penuh warna `owner`. */
export const IsiTas = ({ title, owner, bag, items, answer, punch, close }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { itemAt, ask, countEvery, reveal, punchAt, cta } = isiTasTiming(items.length);
  const last = items.length - 1;

  const current = items.findLastIndex((_, i) => frame >= itemAt(i) + 6);
  let share = 0.5;
  let lean = 0.5;
  items.forEach((item, i) => {
    const step = 0.45 * ((item.of === 'her' ? 0.95 : 0.05) - lean);
    lean += step;
    share += step * spring({ frame: frame - itemAt(i) - 8, fps, config: { damping: 14, stiffness: 110 } });
  });
  share += 0.16 * Math.sin((frame - ask) / 4.5) * interpolate(frame, [ask, ask + 8, reveal - 4, reveal], [0, 1, 1, 0], clamp);
  share += ((owner === 'her' ? 1 : 0) - share) * ease(frame, reveal, reveal + 12, Easing.out(Easing.cubic));

  const left = Math.max(1, 3 - Math.floor((frame - ask) / countEvery));
  let [head, note, since] = [title[0], current < 0 ? title[1] : items[current].text, 0];
  if (frame >= cta) [head, note, since] = [...close, cta];
  else if (frame >= punchAt) [head, note, since] = [...punch, punchAt];
  else if (frame >= reveal) [head, note, since] = [...answer, reveal];
  else if (frame >= ask) [head, note, since] = [`Jawab dalam ${left}`, 'his atau hers?', ask + (3 - left) * countEvery];
  const noteSince = frame < ask && current >= 0 ? itemAt(current) + 6 : since;
  const pop = (from) => String(0.86 + 0.14 * (from ? spring({ frame: frame - from, fps, config: { damping: 13, stiffness: 220 } }) : 1));

  // Tas bergoyang sebelum tiap barang keluar, seolah ada yang mau loncat.
  const next = items.map((_, i) => itemAt(i)).find((at) => frame < at + 8) ?? reveal;
  const shake = interpolate(frame, [next - 16, next - 2, next + 8], [0, 1, 0], clamp);
  const cheer = frame < reveal ? 1 : interpolate(spring({ frame: frame - reveal, fps, config: { damping: 8, stiffness: 170 } }), [0, 1], [1.18, 1]);
  const settle = ease(frame, cta, cta + 16);
  // Di awal tasnya besar di tengah layar, lalu turun buat ngasih tempat isinya.
  const near = 1 - ease(frame, 16, 36);
  const lift = `0px ${-150 * near}px`;
  const namedAt = (i) => (i === last ? punchAt : reveal + 30 + i * 6);
  const visible = (part) => interpolate(part, [0.03, 0.15], [0, 1], clamp) * (1 - settle);
  const label = { position: 'absolute', top: 492, fontWeight: 800, letterSpacing: '-.05em', lineHeight: 1 };
  const line = { position: 'absolute', left: SAFE.left, transformOrigin: '0 50%', whiteSpace: 'nowrap', lineHeight: 1.1 };

  return (
    <AbsoluteFill style={{ fontFamily: sans, color: INK }}>
      <Territory side share={share} />
      <div style={{ ...label, left: SAFE.left, fontSize: 56 + 84 * (1 - share), opacity: visible(1 - share) }}>{WHOSE.his}</div>
      <div style={{ ...label, right: 1080 - SAFE.right, fontSize: 56 + 84 * share, opacity: visible(share) }}>{WHOSE.her}</div>

      <div style={{ ...line, top: SAFE.top + 8, scale: pop(since), fontWeight: 800, fontSize: fitSans([head], HIS_HER_TEXT.head), letterSpacing: '-.05em' }}>{head}</div>
      <div style={{ ...line, top: SAFE.top + 142, scale: pop(noteSince), fontWeight: 500, fontSize: fitSans([note], HIS_HER_TEXT.note), letterSpacing: '-.03em' }}>{note}</div>

      <Stage scale={0.88 - 0.05 * settle} from={[470, 1490]} to={[490, 1524 - 164 * settle]}>
        {items.map((item, i) => (
          <Item key={item.n} item={item} i={i} at={itemAt(i)} last={i === last} namedAt={namedAt(i)} owner={owner} />
        ))}
        <Sticker n={bag} {...BAG} align="center bottom" style={{ transformOrigin: '50% 100%', translate: lift, rotate: `${Math.sin(frame * 1.5) * 4 * shake}deg`, transform: `scale(${1 + 0.05 * shake}, ${1 - 0.07 * shake})`, scale: String(cheer * (1 + 0.5 * near)) }} />
        <Tag x={BAG.x} y={BAG.y + BAG.height / 2 - 28 - 150 * near} size={54 + 14 * near}>
          {frame >= reveal ? `${bag} ${WHOSE[owner]}` : bag}
        </Tag>
      </Stage>

      <Numbers numbers={[bag, ...items.map((item) => item.n)]} at={cta} />

      {items.map((item, i) => (
        <Sound key={item.n} at={itemAt(i)} name="keluar" />
      ))}
      {[0, 1, 2].map((i) => (
        <Sound key={i} at={ask + i * countEvery} name="kunci" volume={0.5} />
      ))}
      <Sound at={reveal} name="menang" />
      <Sound at={punchAt} name="masuk" />
    </AbsoluteFill>
  );
};
