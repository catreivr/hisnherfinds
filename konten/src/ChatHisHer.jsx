import { AbsoluteFill, Easing, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';
import { Cloth } from './binder.jsx';
import { chatTiming, fit, PALETTES, WHO } from './layout.js';

const { fontFamily } = loadFont('normal', { weights: ['500', '700', '800'], subsets: ['latin'] });
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

const INK = '#1c1719';
const SIDE = {
  his: { color: '#cfe4f8', avatar: 48 },
  her: { color: '#fbdf93', avatar: 57 },
};

const heightOf = ({ lines, photos, shout }) => (photos ? [400, 300, 470, 470][photos.length - 1] : shout ? 190 : 50 + lines.length * 62);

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

const Bubble = ({ message, pop, last, owner }) => {
  const mine = message.from === owner;
  const { photos, lines, shout } = message;
  const tail = mine ? '44px 44px 12px 44px' : '44px 44px 44px 12px';
  return (
    <div style={{ display: 'flex', flexDirection: mine ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: 18, transformOrigin: mine ? '92% 100%' : '8% 100%', scale: String(pop), opacity: Math.min(1, pop * 2) }}>
      <Avatar who={message.from} size={76} style={{ opacity: last ? 1 : 0 }} />
      {photos?.length === 1 && <Photo n={photos[0]} style={{ width: 440, height: 400 }} />}
      {photos?.length > 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: '290px 290px', gridTemplateRows: photos.length === 2 ? '300px' : '230px 230px', gap: 10 }}>
          {photos.map((n, i) => (
            <Photo key={n} n={n} style={i === 0 && photos.length === 3 ? { gridRow: 'span 2' } : undefined} />
          ))}
        </div>
      )}
      {lines && (
        <div style={{ background: SIDE[message.from].color, borderRadius: tail, padding: shout ? '0 48px' : '25px 38px', fontWeight: shout ? 800 : 500, fontSize: shout ? fit(lines, { max: 132, width: 700, em: 0.72 }) : 50, lineHeight: shout ? '190px' : '62px', letterSpacing: shout ? '-.03em' : '-.01em', color: INK }}>
          {lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      )}
    </div>
  );
};

const Dots = ({ frame, who }) => (
  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18 }}>
    <Avatar who={who} size={76} />
    <div style={{ background: SIDE[who].color, borderRadius: '44px 44px 44px 12px', height: 100, padding: '0 38px', display: 'flex', alignItems: 'center', gap: 14 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 18, height: 18, borderRadius: 9, background: INK, opacity: 0.35 + 0.5 * Math.max(0, Math.sin(frame / 4 - i * 0.9)), translate: `0px ${-9 * Math.max(0, Math.sin(frame / 4 - i * 0.9))}px` }} />
      ))}
    </div>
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
  const view = 955 - 215 * Math.min(1, cta);
  const scroll = Math.max(0, y - view);

  const shout = frame - (chat.findLast((message) => message.shout && message.at <= frame)?.at ?? -99);
  const jolt = interpolate(shout, [0, 3, 14], [0, 1, 0], clamp);
  const lastAt = chat[chat.length - 1].at;
  const push = interpolate(frame, [lastAt, lastAt + 208], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const list = `Nomornya: ${numbers.join(', ')}`;

  return (
    <AbsoluteFill style={{ fontFamily, background: '#1d1512' }}>
      <Cloth tint={PALETTES[palette].cloth} opacity={0.8} />
      <AbsoluteFill style={{ scale: String(1 + 0.05 * jolt + 0.035 * push), translate: `${Math.sin(shout * 2.4) * 14 * jolt}px 0px`, transformOrigin: '60% 72%' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 492, bottom: 0, overflow: 'hidden', maskImage: 'linear-gradient(transparent, #000 40px)' }}>
          <div style={{ position: 'absolute', left: 48, right: 34, top: 40 - scroll }}>
            {placed.map(({ message, i, top }) => (
              <div key={i} style={{ position: 'absolute', left: 0, right: 0, top }}>
                <Bubble message={message} owner={owner} last={placed[i + 1]?.message.from !== message.from} pop={message.at < 0 ? 1 : spring({ frame: frame - message.at, fps, config: { damping: message.shout ? 9 : 15, stiffness: 240 } })} />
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

      <div style={{ position: 'absolute', left: 48, top: 146, display: 'flex', alignItems: 'center', gap: 22, color: '#fff' }}>
        <Avatar who={contact} size={104} />
        <div>
          <div style={{ fontWeight: 700, fontSize: 48, lineHeight: 1.15 }}>{WHO[contact]}</div>
          <div style={{ fontWeight: 500, fontSize: 36, lineHeight: 1.2, color: typing ? '#fbdf93' : 'rgba(255,255,255,.72)' }}>{typing ? 'mengetik...' : 'online'}</div>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 48, top: 286, fontWeight: 800, fontSize: fit(title, { max: 78, width: 820, em: 0.55 }), lineHeight: '104px', letterSpacing: '-.035em', color: INK }}>
        <span style={{ display: 'inline-block', background: '#fff', borderRadius: '24px 24px 24px 0', padding: '0 28px' }}>{title[0]}</span>
        <br />
        <span style={{ display: 'inline-block', background: '#fff', borderRadius: '0 24px 24px 24px', padding: '0 28px', marginTop: -2 }}>{title[1]}</span>
      </div>

      {frame >= ctaAt && (
        <div style={{ position: 'absolute', left: 48, right: 130, top: 1292, height: 176, borderRadius: 48, background: '#fff', translate: `0px ${(1 - cta) * 700}px`, padding: '0 42px', display: 'flex', flexDirection: 'column', justifyContent: 'center', color: INK }}>
          <div style={{ fontWeight: 800, fontSize: fit([list], { max: 54, width: 800, em: 0.52 }), letterSpacing: '-.03em', lineHeight: 1.2 }}>{list}</div>
          <div style={{ fontWeight: 500, fontSize: 44, letterSpacing: '-.02em', lineHeight: 1.3 }}>Cari di hisnherfinds.vercel.app</div>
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
