import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Cloth, Cover, FindIt, INK, Page, sans } from './binder.jsx';
import { CAROUSEL_PALETTE, CODE, fit, fitSans, pageLayout, PALETTES } from './layout.js';

// Halaman pertama ringnya di kanan, berikutnya di kiri, jadi pas di-swipe terasa kayak balik halaman.
const right = { side: 'right', inset: { left: 62, right: 78, top: 84, bottom: 84 }, rings: [150, 591, 1032] };
const left = { side: 'left', inset: { left: 78, right: 62, top: 84, bottom: 84 }, rings: [150, 591, 1032] };

const Code = ({ x, y, size, children }) => (
  <div style={{ position: 'absolute', left: x - CODE.width / 2, top: y, width: CODE.width, height: CODE.height, borderRadius: 12, background: INK, color: '#fffaf0', display: 'grid', placeItems: 'center', fontFamily: sans, fontWeight: 800, fontSize: size, letterSpacing: '-.02em', whiteSpace: 'nowrap' }}>{children}</div>
);

const Items = ({ numbers, items, grid, style }) => {
  const list = grid ? numbers.map((number) => items[number].code).filter(Boolean) : [];
  const codes = list.length > 0;
  return (
    <div style={{ position: 'absolute', width: 860, height: 1330, ...style }}>
      {pageLayout(numbers, items, { grid, codes }).placed.map(({ number, x, y, w, h, r, label }) => (
        <div key={number}>
          <Img src={staticFile(`${number}.webp`)} style={{ position: 'absolute', left: x, top: y, width: w, height: h, translate: '-50% -50%', rotate: `${r}deg`, filter: 'drop-shadow(0 3px 5px rgba(45,22,12,.34))' }} />
          <div style={{ position: 'absolute', left: label[0], top: label[1], translate: '-50% -50%', fontFamily: sans, fontWeight: 500, fontSize: 42, color: INK }}>({number})</div>
          {codes && items[number].code && (
            <Code x={label[0]} y={label[1] + 28} size={fitSans(list, { max: 48, width: CODE.width - 28 })}>
              {items[number].code}
            </Code>
          )}
        </div>
      ))}
    </div>
  );
};

/** Satu slide carousel: judul, lalu halaman barang, lalu cara belinya. `layout` kategori = selalu kotak-kotak, dengan Kode Produk. */
export const Slide = ({ page, title, cover, pages, items, example, layout, palette = CAROUSEL_PALETTE }) => (
  <AbsoluteFill>
    <Cloth tint={PALETTES[palette].cloth} />
    {page === 0 && (
      <Page {...right}>
        <Cover title={title} size={fit(title, { max: 136, width: 800, em: 0.42 })} style={{ left: 20, right: 60, top: cover ? 96 : 440 }} />
        {cover && <Img src={staticFile(`${cover}.webp`)} style={{ position: 'absolute', left: 170, top: 420, width: 560, height: 690, objectFit: 'contain', rotate: '-3deg', filter: 'drop-shadow(0 4px 7px rgba(45,22,12,.34))' }} />}
      </Page>
    )}
    {page > 0 && page <= pages.length && (
      <Page {...left}>
        <Items numbers={pages[page - 1]} items={items} grid={layout === 'kategori'} style={{ left: 118, top: 14, scale: '.86', transformOrigin: '0 0' }} />
      </Page>
    )}
    {page > pages.length && (
      <Page {...left}>
        <FindIt number={example} name={items[example].name} category={items[example].category} code={layout === 'kategori' ? items[example].code : undefined} style={{ left: 100, top: 90 }} />
      </Page>
    )}
  </AbsoluteFill>
);
