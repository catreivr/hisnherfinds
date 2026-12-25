import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Cloth, Cover, FindIt, INK, Page, sans } from './binder.jsx';
import { fit, pageLayout, PALETTES } from './layout.js';

// Halaman pertama ringnya di kanan, berikutnya di kiri, jadi pas di-swipe terasa kayak balik halaman.
const right = { side: 'right', inset: { left: 62, right: 78, top: 84, bottom: 84 }, rings: [150, 591, 1032] };
const left = { side: 'left', inset: { left: 78, right: 62, top: 84, bottom: 84 }, rings: [150, 591, 1032] };

const Items = ({ numbers, items, style }) => (
  <div style={{ position: 'absolute', width: 860, height: 1330, ...style }}>
    {pageLayout(numbers, items).placed.map(({ number, x, y, w, h, r, label }) => (
      <div key={number}>
        <Img src={staticFile(`${number}.webp`)} style={{ position: 'absolute', left: x, top: y, width: w, height: h, translate: '-50% -50%', rotate: `${r}deg`, filter: 'drop-shadow(0 3px 5px rgba(45,22,12,.34))' }} />
        <div style={{ position: 'absolute', left: label[0], top: label[1], translate: '-50% -50%', fontFamily: sans, fontWeight: 500, fontSize: 42, color: INK }}>({number})</div>
      </div>
    ))}
  </div>
);

/** Satu slide carousel: judul, lalu halaman barang, lalu cara cari nomornya. */
export const Slide = ({ page, title, pages, items, example, palette }) => (
  <AbsoluteFill>
    <Cloth tint={PALETTES[palette].cloth} />
    {page === 0 && (
      <Page {...right}>
        <Cover title={title} size={fit(title, { max: 136, width: 800, em: 0.42 })} style={{ left: 20, right: 60, top: 440 }} />
      </Page>
    )}
    {page > 0 && page <= pages.length && (
      <Page {...left}>
        <Items numbers={pages[page - 1]} items={items} style={{ left: 118, top: 14, scale: '.86', transformOrigin: '0 0' }} />
      </Page>
    )}
    {page > pages.length && (
      <Page {...left}>
        <FindIt number={example} name={items[example].name} category={items[example].category} style={{ left: 100, top: 110 }} />
      </Page>
    )}
  </AbsoluteFill>
);
