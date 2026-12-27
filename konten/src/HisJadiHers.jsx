import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { sans } from './binder.jsx';
import { clamp, ease, INK, Numbers, PEN, Sound, Speech, Stage, Sticker, Stroke, Tag, Territory } from './hisher.jsx';
import { bodyAt, hisHersTiming, itemBox, wrap } from './layout.js';

const HERO = { x: 490, y: 770, width: 620, height: 560 };
// Outfit di akhir: barang dia ditambah celana dan sepatu her.
const { Atasan, Bawahan, Sepatu, Topi } = bodyAt(500);
const BODY = {
  Tas: { x: 196, y: 1000, width: 240, height: 306, tag: [196, 1186] },
  Bawahan: { ...Bawahan, tag: [716, 1240] },
  Sepatu: { ...Sepatu, tag: [722, 1440] },
  Atasan: { ...Atasan, tag: [776, 640] },
  Topi: { ...Topi, tag: [690, 486] },
  Lainnya: { x: 820, y: 1000, width: 110, height: 190, tag: [820, 1126] },
};
const SIZE = 400;

/** Kata "his" raksasa. Huruf i dicoret, jatuh, lalu "er" ditulis pakai spidol di tempatnya. */
const Word = ({ editAt }) => {
  const frame = useCurrentFrame();
  const t = frame - editAt;
  const open = ease(t, 9, 17, Easing.out(Easing.back(1.6)));
  const fall = ease(t, 9, 24, Easing.in(Easing.quad));
  const letter = { display: 'inline-block', fontWeight: 800, fontSize: SIZE, lineHeight: 1, letterSpacing: '-.05em' };
  return (
    <div style={{ position: 'absolute', left: 64, top: 1080, height: SIZE, display: 'flex', whiteSpace: 'nowrap' }}>
      <span style={letter}>h</span>
      <span style={{ position: 'relative', width: interpolate(open, [0, 1], [SIZE * 0.27, SIZE * 0.74]) }}>
        {fall < 1 && (
          <span style={{ position: 'absolute', left: 0, top: 0, translate: `${-30 * fall}px ${760 * fall}px`, rotate: `${-70 * fall}deg` }}>
            <span style={letter}>i</span>
            <Stroke at={editAt} frames={8} width={26} d="M-26 120 L 128 170 L -30 226 L 132 276 L -24 330 L 120 366" />
          </span>
        )}
        <span style={{ position: 'absolute', left: -8, top: 14, fontFamily: PEN.her.font, color: PEN.her.color, fontSize: SIZE * 1.02, lineHeight: 1, rotate: '-4deg', clipPath: `inset(-20% ${100 - 130 * ease(t, 11, 20, Easing.linear)}% -20% -20%)` }}>er</span>
      </span>
      <span style={letter}>s</span>
    </div>
  );
};

/** Label kecil di outfit: nomor dan "hers" hasil coretan. */
const Mine = ({ n }) => (
  <>
    {n} h<span style={{ fontFamily: PEN.her.font, color: PEN.her.color, fontSize: '1.16em', fontWeight: 400, lineHeight: 0 }}>er</span>s
  </>
);

/** Barang dia dipinjam satu-satu sampai labelnya jadi hers, lalu ketahuan semuanya dipakai jadi satu outfit. */
export const HisJadiHers = ({ title, steals, base, ready, asked, excuse, close }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = hisHersTiming(steals.length);
  const { beats, reveal, dropAt, ask, deny, cta } = time;

  const now = beats.findLastIndex(({ at }) => frame >= at);
  const beat = beats[now];
  const steal = steals[now];
  const stealing = frame < reveal;

  // Kuning ngerebut layar tiap label berubah, lalu birunya balik bareng barang berikutnya.
  const taken = ease(frame, beat.edit + 10, beat.edit + 24, Easing.out(Easing.cubic));
  const back = now ? 1 - ease(frame, beat.at, beat.at + 9, Easing.out(Easing.cubic)) : 0;
  const share = stealing ? 0.1 + 0.9 * (taken + back) : 1;
  const enter = now ? spring({ frame: frame - beat.at, fps, config: { damping: 13, stiffness: 170 } }) : 1;
  const leave = ease(frame, beat.end - 9, beat.end, Easing.in(Easing.cubic));
  const tug = interpolate(frame - beat.edit, [8, 14, 24], [0, 1, 0], clamp);

  const script = [
    { at: 0, rows: title },
    ...beats.map(({ say }, i) => ({ at: say, who: 'her', rows: wrap(steals[i].text, 18) })),
    { at: reveal + 6, who: 'her', rows: wrap(ready, 18) },
    { at: ask, who: 'his', rows: wrap(asked, 18) },
    { at: deny, who: 'her', rows: wrap(excuse, 18) },
    { at: cta, rows: close },
  ];
  const line = script.findLast(({ at }) => frame >= at);

  const settle = ease(frame, cta, cta + 16);
  // Pas dia nanya, kamera nyamperin label di baju.
  const zoom = ease(frame, deny + 4, deny + 18) - ease(frame, cta - 10, cta + 4);
  const drop = (at) => spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 150 } });

  return (
    <AbsoluteFill style={{ fontFamily: sans, color: INK }}>
      <Territory side share={Math.min(1, Math.max(0, share))} />

      {stealing && (
        <Stage scale={0.96} from={[64, 1480]} to={[96, 1530]}>
          <Sticker n={steal.n} {...HERO} x={HERO.x - 1400 * (1 - enter) + 1500 * leave} style={{ rotate: `${-14 * (1 - enter) + 16 * tug + 24 * leave}deg`, scale: String(1 + 0.07 * tug) }} />
          <Tag x={820} y={1010} size={58} scale={Math.min(1, enter) * (1 - leave)}>
            {steal.n}
          </Tag>
          <Word editAt={beat.edit} />
        </Stage>
      )}

      {!stealing && (
        <Stage scale={0.9 - 0.14 * settle} from={[498, 1510]} to={[490, 1546 - 184 * settle]}>
        <AbsoluteFill style={{ transformOrigin: '760px 640px', scale: String(1 + 0.5 * zoom) }}>
          {Object.entries(base).map(([slot, n]) => {
            const { tag, ...box } = BODY[slot];
            return (
              <AbsoluteFill key={slot}>
                <Sticker n={n} {...itemBox(undefined, box)} />
                <Tag x={tag[0]} y={tag[1]} size={48}>
                  {n}
                </Tag>
              </AbsoluteFill>
            );
          })}
          {steals.map(({ n, slot }, i) => {
            const { tag, ...box } = BODY[slot];
            const down = drop(dropAt(i));
            return (
              frame >= dropAt(i) && (
                <AbsoluteFill key={n}>
                  <Sticker n={n} {...itemBox(undefined, box)} style={{ translate: `0px ${-900 * (1 - down)}px`, rotate: `${(1 - down) * (i % 2 ? 24 : -24)}deg` }} />
                  <Tag x={tag[0]} y={tag[1]} size={48} scale={Math.min(1.1, drop(dropAt(i) + 6))}>
                    <Mine n={n} />
                  </Tag>
                </AbsoluteFill>
              )
            );
          })}
        </AbsoluteFill>
        </Stage>
      )}

      <Speech {...line} />
      <Numbers numbers={[...steals.map(({ n }) => n), ...Object.values(base)]} at={cta} />

      {beats.map(({ at, edit, end }, i) => (
        <AbsoluteFill key={steals[i].n}>
          {i > 0 && <Sound at={at} name="masuk" volume={0.6} />}
          <Sound at={edit} name="coret" />
          <Sound at={edit + 11} name="tulis" volume={0.6} />
          <Sound at={end - 9} name="buang" volume={0.6} />
          <Sound at={dropAt(i) + 5} name="kunci" volume={0.6} />
        </AbsoluteFill>
      ))}
      <Sound at={dropAt(steals.length)} name="menang" />
      <Sound at={ask} name="masuk" />
      <Sound at={deny} name="kirim" />
      <Sound at={cta} name="masuk" volume={0.6} />
    </AbsoluteFill>
  );
};
