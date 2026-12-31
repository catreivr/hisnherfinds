import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Cloth, Cover, INK, Page, sans } from './binder.jsx';
import { CAROUSEL_PALETTE, fit, PALETTES, priceText } from './layout.js';

// Post yang di-pin di profil: cara beli dari nomor di slide sampai kebuka di Shopee. Foto webnya potret asli hisnherfinds.vercel.app.
const right = { side: 'right', inset: { left: 62, right: 78, top: 84, bottom: 84 }, rings: [150, 591, 1032] };
const left = { side: 'left', inset: { left: 78, right: 62, top: 84, bottom: 84 }, rings: [150, 591, 1032] };
const RED = '#c2321f';
const WEB = { width: 390, height: 700 };

/** Lingkaran spidol. Posisinya dari tengah. */
const Mark = ({ x, y, w, h }) => (
  <svg width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, overflow: 'visible' }}>
    <path d="M62 4 C 22 -4, -2 24, 3 54 C 8 90, 50 104, 80 90 C 106 76, 104 30, 78 10 C 64 0, 44 0, 30 8" fill="none" stroke={RED} strokeWidth="8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
  </svg>
);

const Words = ({ y, size = 44, weight = 500, children }) => <div style={{ position: 'absolute', left: 60, right: 60, top: y, textAlign: 'center', fontFamily: sans, fontWeight: weight, fontSize: size, lineHeight: 1.3, color: INK }}>{children}</div>;
const Photo = ({ number, style }) => <Img src={staticFile(`${number}.webp`)} style={{ position: 'absolute', objectFit: 'contain', filter: 'drop-shadow(0 4px 7px rgba(45,22,12,.34))', ...style }} />;
const Tag = ({ number, price, x, y, size = 42 }) => (
  <div style={{ position: 'absolute', left: x, top: y, translate: '-50% -50%', whiteSpace: 'nowrap', fontFamily: sans, color: INK, fontSize: size }}>
    <span style={{ fontWeight: 500 }}>({number})</span> <b style={{ fontWeight: 800, fontSize: size * 0.9 }}>{priceText(price)}</b>
  </div>
);

/** Layar HP dengan alamat web di atasnya. `mark` = bagian yang dilingkari, dalam ukuran layar aslinya. */
const Phone = ({ file, mark, markUrl, width = 420, top = 300 }) => {
  const scale = width / WEB.width;
  return (
    <div style={{ position: 'absolute', left: 470 - width / 2, top, width }}>
      <div style={{ borderRadius: 40, overflow: 'hidden', background: '#ece9e4', boxShadow: '0 0 0 9px #2a1b17, 0 20px 40px rgba(40,20,10,.3)' }}>
        <div style={{ height: 76, display: 'grid', placeItems: 'center' }}>
          <div style={{ width: '88%', height: 50, borderRadius: 25, background: '#fff', display: 'grid', placeItems: 'center', fontFamily: sans, fontWeight: 500, fontSize: 28, color: INK }}>hisnherfinds.vercel.app</div>
        </div>
        <Img src={staticFile(file)} style={{ display: 'block', width, height: WEB.height * scale }} />
      </div>
      {markUrl && <Mark x={width / 2} y={38} w={width + 24} h={92} />}
      {mark && <Mark x={mark.x * scale} y={76 + mark.y * scale} w={mark.w * scale} h={mark.h * scale} />}
    </div>
  );
};

const STEPS = [
  { title: ['1. Lihat nomornya', 'di dekat fotonya'] },
  { title: ['2. Buka di browser', 'hisnherfinds.vercel.app'] },
  { title: ['3. Ketik nomornya', 'di kotak pencarian'] },
  { title: ['4. Klik fotonya', 'langsung ke Shopee'] },
];

export const CaraBeli = ({ page = 0, number, price, cover }) => (
  <AbsoluteFill>
    <Cloth tint={PALETTES[CAROUSEL_PALETTE].cloth} />
    {page === 0 ? (
      <Page {...right}>
        <Cover title={['Cara beli', 'barang di sini']} size={136} style={{ left: 20, right: 60, top: 84 }} />
        {cover.map((item) => (
          <div key={item.number}>
            <Photo number={item.number} style={{ left: item.x - item.w / 2, top: item.y - item.h / 2, width: item.w, height: item.h, rotate: `${item.r}deg` }} />
            <Tag number={item.number} price={item.price} x={item.x} y={item.y + item.h / 2 + 40} />
          </div>
        ))}
        <Words y={1062} size={48} weight={800}>Swipe, cuma 4 langkah</Words>
      </Page>
    ) : (
      <Page {...left}>
        <Cover title={STEPS[page - 1].title} size={fit(STEPS.flatMap(({ title }) => title), { max: 104, width: 800, em: 0.4 })} style={{ left: 60, right: 60, top: 40 }} />
        {page === 1 && (
          <>
            <Photo number={number} style={{ left: 170, top: 310, width: 600, height: 560 }} />
            <Tag number={number} price={price} x={470} y={940} size={76} />
            <Mark x={333} y={942} w={206} h={128} />
            <Words y={1044}>Harganya bisa berubah.</Words>
          </>
        )}
        {page === 2 && (
          <>
            <Phone file="cara-beli-depan.webp" markUrl mark={{ x: 346, y: 654, w: 84, h: 84 }} />
            <div style={{ position: 'absolute', left: 700, top: 1052, fontFamily: sans, fontWeight: 800, fontSize: 42, color: RED }}>klik ini</div>
          </>
        )}
        {page === 3 && <Phone file="cara-beli-hasil.webp" mark={{ x: 228, y: 654, w: 330, h: 84 }} />}
        {page === 4 && (
          <>
            <div style={{ position: 'absolute', left: 215, top: 330, width: 510, height: 596, overflow: 'hidden', mixBlendMode: 'multiply' }}>
              <Img src={staticFile('cara-beli-hasil.webp')} style={{ position: 'absolute', width: WEB.width * 3, left: -20 * 3, top: -300 * 3 }} />
            </div>
            <Mark x={215 + (162 - 20) * 3} y={330 + (442 - 300) * 3} w={150} h={150} />
            <Words y={968}>Tinggal checkout kayak biasa.</Words>
            <Words y={1036} size={36}>Semua link di web ini link affiliate.</Words>
          </>
        )}
      </Page>
    )}
  </AbsoluteFill>
);
