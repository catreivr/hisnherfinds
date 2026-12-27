import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadPrint } from '@remotion/google-fonts/Tinos';
import { sans } from './binder.jsx';
import { COLOR, ease, INK, Numbers, Sound, Stage, Sticker, Stroke, Tag, Write } from './hisher.jsx';
import { fitSans, ulanganTiming } from './layout.js';

const print = loadPrint('normal', { weights: ['400', '700'], subsets: ['latin'] }).fontFamily;

const FIRST = 780;
const PITCH = 960;
const EXTRA = 150;
const FOCUS = 320;
const X = 480;

/** Posisi tiap soal di kertas. Soal yang ada balasannya butuh satu baris lagi. */
const places = (questions) => {
  let y = FIRST;
  return questions.map(({ reply }) => {
    const top = y;
    y += PITCH + (reply ? EXTRA : 0);
    return top;
  });
};

const Question = ({ q, i, time }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wrong = !q.right;
  const answerWidth = Math.min(760, q.answer.length * 58 + 40);
  const nudge = spring({ frame: frame - time.at, fps, config: { damping: 9, stiffness: 160 } });
  return (
    <>
      <div style={{ position: 'absolute', left: 104, top: 0, fontFamily: print, fontSize: 70, lineHeight: 1 }}>{i + 1}. Ini apa?</div>
      <Sticker n={q.n} x={X} y={315} width={620} height={430} style={{ rotate: `${(1 - nudge) * -7}deg` }} />
      <Tag x={860} y={500} size={50} background={COLOR.her}>
        {q.n}
      </Tag>
      <div style={{ position: 'absolute', left: 104, top: 716, width: 800, borderBottom: '7px dotted #8d8a86' }} />
      <Write at={time.write} frames={time.writing} pen="him" size={150} style={{ left: 120, top: 560 }}>
        {q.answer}
      </Write>
      {wrong && <Stroke at={time.mark} d={`M110 662 C ${110 + answerWidth * 0.4} 640, ${110 + answerWidth * 0.7} 676, ${110 + answerWidth} 650`} />}
      {wrong ? (
        <>
          <Stroke at={time.mark + 5} d="M842 590 L 940 700" />
          <Stroke at={time.mark + 9} d="M944 586 L 838 706" />
        </>
      ) : (
        <Stroke at={time.mark} frames={8} width={26} d="M812 640 L 862 706 L 968 540" />
      )}
      <Write at={time.fix} frames={time.fixing} pen="her" size={q.right ? 100 : 132} style={{ left: 130, top: q.right ? 748 : 736 }}>
        {q.name}
      </Write>
      {q.reply && (
        <Write at={time.reply} frames={time.replying} pen="him" size={128} style={{ left: 250, top: 884 }}>
          {q.reply}
        </Write>
      )}
    </>
  );
};

/** Cowoknya dikasih ulangan nama barang. Kamera turun soal demi soal, lalu balik ke atas buat ngasih nilai. */
export const Ulangan = ({ title, topic, grade, questions, note, close }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { items, up, score, verdict, cta } = ulanganTiming(questions);
  const tops = places(questions);
  const end = tops.at(-1) + PITCH + 60;

  let camera = 0;
  items.forEach(({ at }, i) => {
    camera += (tops[i] - FOCUS - (i ? tops[i - 1] - FOCUS : 0)) * ease(frame, at - 12, at + 2, Easing.inOut(Easing.cubic));
  });
  camera *= 1 - ease(frame, up, up + 16, Easing.inOut(Easing.cubic));
  const thud = [...items.map(({ mark }) => mark), score].reduce((sum, at) => sum + interpolate(frame - at, [0, 2, 9], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), 0);
  const sticky = spring({ frame: frame - cta, fps, config: { damping: 13, stiffness: 150 } });
  const field = { position: 'absolute', left: 104, fontFamily: print, fontSize: 58, lineHeight: 1 };

  return (
    <AbsoluteFill style={{ fontFamily: sans, color: INK, background: COLOR.her }}>
      <Stage scale={0.9} from={[104, 156]} to={[100, 270]}>
      <div style={{ position: 'absolute', inset: 0, translate: `0px ${-camera + 7 * thud}px` }}>
        <div style={{ position: 'absolute', left: 40, top: 96, width: 1240, height: end - 96, background: '#fffdf9', boxShadow: '0 14px 40px rgba(90,60,0,.28)' }} />

        <div style={{ position: 'absolute', left: 40, width: 1000, top: 156, textAlign: 'center', fontFamily: print, fontWeight: 700, fontSize: 92, lineHeight: 1, letterSpacing: '-.02em' }}>{title}</div>
        <div style={{ position: 'absolute', left: 40, width: 1000, top: 268, textAlign: 'center', fontFamily: print, fontSize: 60, lineHeight: 1 }}>{topic}</div>
        <div style={{ position: 'absolute', left: 90, width: 900, top: 354, height: 6, borderTop: '7px solid', borderBottom: '3px solid' }} />
        <div style={{ ...field, top: 414 }}>Nama :</div>
        <Write at={-99} pen="him" size={112} style={{ left: 290, top: 362 }}>
          him
        </Write>
        <div style={{ ...field, top: 520 }}>Kelas :</div>
        <Write at={-99} pen="him" size={92} style={{ left: 286, top: 480 }}>
          {grade}
        </Write>
        <div style={{ position: 'absolute', left: 722, top: 398, width: 250, height: 236, border: '5px solid', fontFamily: print, fontSize: 44, lineHeight: 1, padding: '10px 14px' }}>Nilai</div>
        <Write at={score} frames={9} pen="her" size={210} style={{ left: 752, top: 424 }}>
          {String(Math.round((100 * questions.filter(({ right }) => right).length) / questions.length))}
        </Write>
        <Stroke at={score + 9} frames={12} width={14} d="M930 440 C 820 392, 700 450, 716 560 C 730 672, 960 672, 978 556 C 990 470, 900 424, 826 436" />
        <Write at={verdict} frames={12} pen="her" size={128} style={{ left: 130, top: 600, rotate: '-4deg' }}>
          {note}
        </Write>

        {questions.map((q, i) => (
          <div key={q.n} style={{ position: 'absolute', left: 0, top: tops[i], width: 1080, height: PITCH, opacity: 1 - 0.86 * ease(frame, cta - 6, cta + 8) }}>
            <Question q={q} i={i} time={items[i]} />
          </div>
        ))}
      </div>
      </Stage>

      {frame >= cta && (
        <div style={{ position: 'absolute', left: 124, top: 900, width: 730, boxSizing: 'border-box', padding: '66px 48px 70px', background: COLOR.her, boxShadow: '0 18px 34px rgba(60,40,0,.3)', rotate: `${-2.5 + (1 - sticky) * 14}deg`, translate: `0px ${(1 - sticky) * 900}px` }}>
          {close.map((row) => (
            <div key={row} style={{ fontWeight: 800, fontSize: fitSans(close, { max: 108, width: 634 }), lineHeight: 1.08, letterSpacing: '-.05em', whiteSpace: 'nowrap' }}>{row}</div>
          ))}
        </div>
      )}
      <Numbers numbers={questions.map(({ n }) => n)} at={cta + 8} background={COLOR.his} />

      {items.map((time, i) => (
        <AbsoluteFill key={questions[i].n}>
          <Sound at={time.write} name="tulis" volume={0.7} />
          <Sound at={time.mark} name={questions[i].right ? 'menang' : 'coret'} volume={0.8} />
          <Sound at={time.fix} name="tulis" volume={0.5} />
          {questions[i].reply && <Sound at={time.reply} name="tulis" volume={0.7} />}
        </AbsoluteFill>
      ))}
      <Sound at={up} name="buang" volume={0.7} />
      <Sound at={score} name="coret" />
      <Sound at={score + 9} name="coret" />
      <Sound at={verdict} name="tulis" volume={0.6} />
      <Sound at={cta} name="masuk" />
    </AbsoluteFill>
  );
};

