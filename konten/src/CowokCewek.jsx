import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';
import { COLOR, ease, INK, Numbers, Sound, Sticker, Tag, Territory } from './hisher.jsx';
import { cowokCewekLayout, cowokCewekTiming, fitSans, HIS_HER_TEXT, itemBox, SAFE, WHOSE } from './layout.js';

const mix = (t, from, to) => from + (to - from) * t;
/** Pindah dari satu tempat ke tempat lain. Tempat = { x, y, size }. */
const move = (t, from, to) => ({ x: mix(t, from.x, to.x), y: mix(t, from.y, to.y), size: mix(t, from.size, to.size) });

const Thing = ({ item, box, at, turn = 0, tag, tagSize = 46, tagColor, origin = '50% 50%' }) => {
  const full = itemBox(item, box);
  // Ukurannya langsung diubah, bukan pakai scale, supaya porosnya cuma dipakai buat goyangan.
  const [width, height] = [full.width * at.size, full.height * at.size];
  return (
    <>
      <Sticker n={item.n} x={at.x} y={at.y} width={width} height={height} style={{ rotate: `${turn}deg`, transformOrigin: origin }} />
      {tag && (
        <Tag x={at.x} y={at.y + height / 2 + 24} size={tagSize} background={tagColor ?? '#fff'}>
          {tag}
        </Tag>
      )}
    </>
  );
};

/** Bawaan his cuma satu, bawaan hers keluar terus dari tasnya. Ujungnya ketahuan siapa yang bawain tasnya. */
export const CowokCewek = ({ title, his, bag, items, who, answer, close, tag }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = cowokCewekTiming(items.length);
  const place = cowokCewekLayout(items.length);
  const pop = (from, config = { damping: 13, stiffness: 150 }) => spring({ frame: frame - from, fps, config });

  const squeeze = ease(frame, time.itemAt[0] - 14, time.itemAt[0] + 6);
  const pack = ease(frame, time.who, time.who + 18);
  const carried = ease(frame, time.him, time.him + 14, Easing.out(Easing.cubic));
  const end = frame >= time.cta ? pop(time.cta) : 0;

  // Kuning ngedesak biru tiap kali ada barang keluar, lalu biru balik nutupin semuanya.
  const pushes = time.itemAt.reduce((sum, at) => sum + 0.02 * Math.max(0, 1 - Math.abs(frame - at - 5) / 7), 0);
  const share = (mix(squeeze, place.split.start, place.split.list) + pushes) * (1 - carried);

  const current = time.itemAt.findLastIndex((at) => frame >= at);
  let [head, note, since] = [title[0], title[1], 0];
  if (current >= 0) [note, since] = [items[current].text, time.itemAt[current]];
  if (frame >= time.who) [head, note, since] = [...who, time.who];
  if (frame >= time.him) [head, note, since] = [...answer, time.him];
  if (frame >= time.cta) [head, note, since] = [...close, time.cta];
  const headSince = frame < time.who ? 0 : since;
  const bump = (from) => String(0.86 + 0.14 * (from ? pop(from, { damping: 13, stiffness: 220 }) : 1));

  // Tas: besar di awal, mengecil jadi sumber barang, lalu besar lagi pas mau dibawain.
  let bagAt = move(squeeze, place.bag.start, place.bag.list);
  bagAt = move(pack, bagAt, place.bag.carry);
  bagAt = move(end, bagAt, place.grid[items.length + 1]);
  const next = time.itemAt.find((at) => frame < at + 6) ?? 1e6;
  const shake = frame < time.who ? interpolate(frame, [next - 12, next - 1, next + 6], [0.25, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const swing = carried * (1 - end) * 6 * Math.sin((frame - time.him) / 6);

  let hisAt = move(squeeze, place.his.start, place.his.list);
  hisAt = move(pack, hisAt, place.his.wait);
  hisAt = move(carried, hisAt, place.his.carry);
  hisAt = move(end, hisAt, place.grid[0]);

  const line = { position: 'absolute', left: SAFE.left, transformOrigin: '0 50%', whiteSpace: 'nowrap', lineHeight: 1.1 };
  const label = { position: 'absolute', left: SAFE.left, fontWeight: 800, letterSpacing: '-.05em', lineHeight: 1, translate: '0 -50%', opacity: 1 - Math.max(pack, end) };

  return (
    <AbsoluteFill style={{ fontFamily: sans, color: INK }}>
      <Territory share={share} />

      <div style={{ ...line, top: SAFE.top + 8, scale: bump(headSince), fontWeight: 800, fontSize: fitSans([head], HIS_HER_TEXT.head), letterSpacing: '-.05em' }}>{head}</div>
      <div style={{ ...line, top: SAFE.top + 142, scale: bump(since), fontWeight: 500, fontSize: fitSans([note], HIS_HER_TEXT.note), letterSpacing: '-.03em' }}>{note}</div>

      <div style={{ ...label, top: mix(squeeze, place.label.start.his, place.label.list.his), fontSize: mix(squeeze, 150, 112) }}>{WHOSE.his}</div>
      <div style={{ ...label, top: mix(squeeze, place.label.start.hers, place.label.list.hers), fontSize: mix(squeeze, 150, 104) }}>{WHOSE.her}</div>

      {items.map((item, i) => {
        const born = time.itemAt[i];
        if (frame < born) return null;
        // Yang terakhir keluar masuk duluan.
        const back = time.who + 2 + (items.length - 1 - i) * 2;
        const again = time.cta + i;
        const inside = { ...bagAt, size: 0.2 };
        let at;
        let turn;
        if (frame < again) {
          const out = pop(born);
          const away = ease(frame, back, back + 11, Easing.in(Easing.cubic));
          if (away >= 1) return null;
          at = move(away, move(out, { ...place.bag.list, size: 0.25 }, place.list[i]), inside);
          // Melambung sebentar supaya barangnya sempat kelihatan besar.
          const air = Math.sin(Math.PI * ease(frame, born, born + 13, Easing.linear));
          at.size *= 1 + 0.45 * air;
          at.y -= 50 * air;
          turn = (1 - Math.min(1, out)) * (i % 2 ? 60 : -60) + [-5, 4, 5, -4][i % 4];
        } else {
          at = move(pop(again), inside, place.grid[i + 1]);
          turn = [4, -4, 3][i % 3];
        }
        return <Thing key={item.n} item={item} box={place.cell} at={at} turn={turn} tag={at.size > 0.6 && item.n} />;
      })}

      <Thing
        item={bag}
        box={place.bagBox}
        at={bagAt}
        origin="50% 0%"
        turn={Math.sin(frame * 1.6) * 5 * shake + swing}
        tag={frame >= time.him && frame < time.cta ? tag : bag.n}
        tagColor={frame >= time.him && frame < time.cta ? COLOR.her : undefined}
        tagSize={mix(Math.max(1 - squeeze, pack) * (1 - end), 46, 60)}
      />
      <Thing item={his} box={place.hisBox} at={hisAt} turn={-4 + 3 * Math.sin(frame / 11) * (1 - end)} tag={his.n} tagSize={mix(squeeze, 60, 46)} />

      {/* Nomornya udah nempel di tiap barang, jadi kartunya cukup nunjukin tempat nyarinya. */}
      <Numbers numbers={['nomornya']} at={time.cta + 6} />

      {items.map((item, i) => (
        <Sound key={item.n} at={time.itemAt[i]} name="keluar" />
      ))}
      <Sound at={time.who + 14} name="buang" />
      <Sound at={time.him} name="menang" />
      <Sound at={time.cta} name="masuk" />
    </AbsoluteFill>
  );
};
