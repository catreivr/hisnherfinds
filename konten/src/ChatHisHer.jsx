import { AbsoluteFill, Easing, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';
import { Cloth } from './binder.jsx';
import { chatTiming, fit, PALETTES, SAFE, WHO } from './layout.js';

const { fontFamily } = loadFont('normal', { weights: ['500', '700', '800'], subsets: ['latin'] });
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

const INK = '#1c1719';
const SIDE = {
  his: { color: '#cfe4f8', avatar: 48 },
  her: { color: '#fbdf93', avatar: 57 },
};

// Kolom chat berhenti sebelum tombol like, jadi balon di kanan tetap kebaca pas lewat di bawah.
const COLUMN = { left: SAFE.left + 8, width: SAFE.railRight - SAFE.left - 16 };
const CHAT_TOP = 600;
const LINE = 62;

const heightOf = ({ lines, photos, shout }) => (photos ? [400, 300, 470, 470][photos.length - 1] : shout ? 190 : 50 + lines.length * LINE);

const Avatar = ({ who, size, style }) => (
  <div style={{ width: size, height: size, borderRadius: size, background: SIDE[who].color, display: 'grid', placeItems: 'center', flex: 'none', ...style }}>
    <Img src={staticFile(`${SIDE[who].avatar}.webp`)} style={{ width: size * 0.74, height: size * 0.74, objectFit: 'contain' }} />
  </div>
);

const Photo = ({ n, style }) => (
  <div style={{ position: 'relative', background: '#fff', borderRadius: 34, display: 'grid', placeItems: 'center', overflow: 'hidden', ...style }}>
    <Img src={staticFile(`${n}.webp`)} style={{ position: 'absolute', left: '10%', top: '10%', width: '80%', height: '80%', objectFit: 'contain' }} />
    <span style={{ position: 'absolute', left: 14, top: 14, background: INK, color: '#fff', fontWeight: 700, fontSize: 34, lineHeight: '50px', padding: '0 16px', borderRadius: 25 }}>{n}</span>
  </div>
);

const Bubble = ({ message, pop, owner }) => {
  const mine = message.from === owner;
  const { photos, lines, shout } = message;
  const tail = mine ? '44px 44px 12px 44px' : '44px 44px 44px 12px';
  return (
    <div style={{ display: 'flex', flexDirection: mine ? 'row-reverse' : 'row', transformOrigin: mine ? '92% 100%' : '8% 100%', scale: String(pop), opacity: Math.min(1, pop * 2) }}>
      {photos?.length === 1 && <Photo n={photos[0]} style={{ width: 440, height: 400 }} />}
      {photos?.length > 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: '290px 290px', gridTemplateRows: photos.length === 2 ? '300px' : '230px 230px', gap: 10 }}>
          {photos.map((n, i) => (
            <Photo key={n} n={n} style={i === 0 && photos.length === 3 ? { gridRow: 'span 2' } : undefined} />
          ))}
        </div>
      )}
      {lines && (
        <div style={{ background: SIDE[message.from].color, borderRadius: tail, padding: shout ? '0 48px' : '25px 38px', fontWeight: shout ? 800 : 500, fontSize: shout ? fit(lines, { max: 132, width: COLUMN.width - 96, em: 0.72 }) : fit(lines, { max: 50, width: COLUMN.width - 76, em: 0.535 }), lineHeight: shout ? '190px' : `${LINE}px`, whiteSpace: 'nowrap', letterSpacing: shout ? '-.03em' : '-.01em', color: INK }}>
          {lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      )}
    </div>
  );
};

const Dots = ({ frame, who }) => (
  <div style={{ background: SIDE[who].color, borderRadius: '44px 44px 44px 12px', height: 100, padding: '0 38px', display: 'flex', alignItems: 'center', gap: 14 }}>
    {[0, 1, 2].map((i) => (
      <span key={i} style={{ width: 18, height: 18, borderRadius: 9, background: INK, opacity: 0.35 + 0.5 * Math.max(0, Math.sin(frame / 4 - i * 0.9)), translate: `0px ${-9 * Math.max(0, Math.sin(frame / 4 - i * 0.9))}px` }} />
    ))}
  </div>
);

/** Chat his & her. `owner` = yang pegang HP, jadi balon chat-nya di kanan. Barangnya dikirim sebagai foto. */
export const ChatHisHer = ({ title, messages, owner = 'her', ending, numbers, palette }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { placed: chat, typing: typingAt, cta: ctaAt } = chatTiming({ messages, owner, ending });
  const contact = owner === 'her' ? 'his' : 'her';
  const typing = typingAt.find(([from, to]) => frame >= from && frame < to);
  const cta = spring({ frame: frame - ctaAt, fps, config: { damping: 16, stiffness: 150 } });

  // Posisi tiap pesan dihitung dari tinggi pesan sebelumnya, lalu semuanya digeser naik kalau sudah penuh.
  let y = 0;
  const placed = [];
  chat.forEach((message, i) => {
    if (frame < message.at) return;
    const gap = i === 0 ? 0 : chat[i - 1].from === message.from ? 12 : 30;
    const room = interpolate(frame - message.at, [0, 7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    placed.push({ message, i, top: y + gap });
    y += (heightOf(message) + gap) * room;
  });
  const dotsTop = y + 24;
  if (typing) y += 124 * interpolate(frame, [typing[0], typing[0] + 6, typing[1] - 1, typing[1]], [0, 1, 1, 0], clamp);
  const view = SAFE.bottom - 14 - CHAT_TOP - 194 * Math.min(1, cta);
  const scroll = Math.max(0, y - view);

  const shout = frame - (chat.findLast((message) => message.shout && message.at <= frame)?.at ?? -99);
  const jolt = interpolate(shout, [0, 3, 14], [0, 1, 0], clamp);
  const lastAt = chat[chat.length - 1].at;
  const push = interpolate(frame, [lastAt, lastAt + 208], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const card = [`Cari ${numbers.join(', ')}`, 'di hisnherfinds.vercel.app'];

  return (
    <AbsoluteFill style={{ fontFamily, background: '#1d1512' }}>
      <Cloth tint={PALETTES[palette].cloth} opacity={0.8} />
      <AbsoluteFill style={{ scale: String(1 + 0.03 * jolt + 0.018 * push), translate: `${Math.sin(shout * 2.4) * 14 * jolt}px 0px`, transformOrigin: `${COLUMN.left + COLUMN.width / 2}px ${SAFE.bottom}px` }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: CHAT_TOP - 40, bottom: 0, overflow: 'hidden', maskImage: 'linear-gradient(transparent, #000 40px)' }}>
          <div style={{ position: 'absolute', ...COLUMN, top: 40 - scroll }}>
            {placed.map(({ message, i, top }) => (
              <div key={i} style={{ position: 'absolute', left: 0, right: 0, top }}>
                <Bubble message={message} owner={owner} pop={message.at < 0 ? 1 : spring({ frame: frame - message.at, fps, config: { damping: message.shout ? 9 : 15, stiffness: 240 } })} />
              </div>
            ))}
            {typing && (
              <div style={{ position: 'absolute', left: 0, top: dotsTop }}>
                <Dots frame={frame} who={contact} />
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>

      <div style={{ position: 'absolute', left: SAFE.left, top: SAFE.top + 4, display: 'flex', alignItems: 'center', gap: 20, color: '#fff' }}>
        <Avatar who={contact} size={84} />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 46 }}>{WHO[contact]}</div>
          <div style={{ fontWeight: 500, fontSize: 36, color: typing ? '#fbdf93' : 'rgba(255,255,255,.72)' }}>{typing ? 'mengetik...' : 'online'}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: SAFE.left, top: SAFE.top + 104, fontWeight: 800, fontSize: fit(title, { max: 78, width: 832, em: 0.55 }), lineHeight: '104px', letterSpacing: '-.035em', color: INK }}>
        <span style={{ display: 'inline-block', background: '#fff', borderRadius: '24px 24px 24px 0', padding: '0 28px' }}>{title[0]}</span>
        <br />
        <span style={{ display: 'inline-block', background: '#fff', borderRadius: '0 24px 24px 24px', padding: '0 28px', marginTop: -2 }}>{title[1]}</span>
      </div>

      {frame >= ctaAt && (
        <div style={{ position: 'absolute', left: SAFE.left, width: SAFE.railRight - SAFE.left, top: SAFE.bottom - 184, height: 180, boxSizing: 'border-box', borderRadius: 48, background: '#fff', translate: `0px ${(1 - cta) * 900}px`, padding: '0 42px', whiteSpace: 'nowrap', display: 'flex', flexDirection: 'column', justifyContent: 'center', color: INK }}>
          <div style={{ fontWeight: 800, fontSize: fit([card[0]], { max: 60, width: 705, em: 0.54 }), letterSpacing: '-.03em', lineHeight: 1.2 }}>{card[0]}</div>
          <div style={{ fontWeight: 500, fontSize: fit([card[1]], { max: 48, width: 705, em: 0.54 }), letterSpacing: '-.02em', lineHeight: 1.3 }}>{card[1]}</div>
        </div>
      )}

      {chat.filter((message) => message.at >= 0).map((message) => (
        <Sequence key={message.at} from={message.at} durationInFrames={20} layout="none">
          <Html5Audio src={staticFile(message.from === owner ? 'suara/kirim.wav' : 'suara/masuk.wav')} volume={message.shout ? 0.9 : 0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
