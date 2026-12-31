import { AbsoluteFill, Img, staticFile } from 'remotion';
import { Cloth, Cover, FindIt, INK, Page, sans } from './binder.jsx';
import { CAROUSEL_PALETTE, CODE, fit, fitSans, isPerfume, NOTE, noteSize, pageLayout, PALETTES, priceText, scentLayout, TAG } from './layout.js';

// Halaman pertama ringnya di kanan, berikutnya di kiri, jadi pas di-swipe terasa kayak balik halaman.
const right = { side: 'right', inset: { left: 62, right: 78, top: 84, bottom: 84 }, rings: [150, 591, 1032] };
const left = { side: 'left', inset: { left: 78, right: 62, top: 84, bottom: 84 }, rings: [150, 591, 1032] };

const Code = ({ x, y, size, children }) => (
  <div style={{ position: 'absolute', left: x - CODE.width / 2, top: y, width: CODE.width, height: CODE.height, borderRadius: 12, background: INK, color: '#fffaf0', display: 'grid', placeItems: 'center', fontFamily: sans, fontWeight: 800, fontSize: size, letterSpacing: '-.02em', whiteSpace: 'nowrap' }}>{children}</div>
);

const Note = ({ x, y, size, children: [kind, detail] }) => (
  <div style={{ position: 'absolute', left: x - NOTE.width / 2, top: y, width: NOTE.width, textAlign: 'center', fontFamily: sans, fontSize: size, lineHeight: `${NOTE.line}px`, color: INK, whiteSpace: 'nowrap' }}>
    <div style={{ fontWeight: 800 }}>{kind}</div>
    <div style={{ fontWeight: 500 }}>{detail}</div>
  </div>
);

/** Nomor barang dan harganya. */
const Tag = ({ number, price, label: [x, y], stack }) => (
  <div style={{ position: 'absolute', left: x, top: y - TAG.line / 2, translate: { left: '0', right: '-100%' }[stack] ?? '-50%', display: 'flex', flexDirection: stack ? 'column' : 'row', alignItems: { left: 'flex-start', right: 'flex-end' }[stack] ?? 'center', columnGap: TAG.gap, fontFamily: sans, lineHeight: `${TAG.line}px`, color: INK, whiteSpace: 'nowrap' }}>
    <span style={{ fontWeight: 500, fontSize: TAG.number }}>({number})</span>
    {price && <span style={{ fontWeight: 800, fontSize: TAG.price, letterSpacing: '-.02em' }}>{priceText(price)}</span>}
  </div>
);

const Items = ({ numbers, items, notes, layout, style }) => {
  const grid = layout === 'kategori';
  const list = grid ? numbers.map((number) => items[number].code).filter(Boolean) : [];
  const codes = list.length > 0;
  const explained = grid ? numbers.map((number) => notes[number]).filter(Boolean) : [];
  const { placed } = layout === 'parfum' ? scentLayout(numbers, items) : pageLayout(numbers, items, { grid, codes, notes: grid ? notes : {} });
  return (
    <div style={{ position: 'absolute', width: 860, height: 1330, ...style }}>
      {placed.map(({ number, x, y, w, h, r, label, stack }) => (
        <div key={number}>
          <Img src={staticFile(`${number}.webp`)} style={{ position: 'absolute', left: x, top: y, width: w, height: h, translate: '-50% -50%', rotate: `${r}deg`, filter: 'drop-shadow(0 3px 5px rgba(45,22,12,.34))' }} />
          <Tag number={number} price={items[number].price} label={label} stack={stack} />
          {grid && notes[number] && (
            <Note x={label[0]} y={label[1] + 28} size={noteSize(explained)}>
              {notes[number]}
            </Note>
          )}
          {codes && items[number].code && (
            <Code x={label[0]} y={label[1] + 28 + (notes[number] ? NOTE.gap : 0)} size={fitSans(list, { max: 48, width: CODE.width - 28 })}>
              {items[number].code}
            </Code>
          )}
        </div>
      ))}
    </div>
  );
};

/** Gambar di cover. Di layout parfum, botolnya ditemenin atasan dari halamannya, supaya kelihatan ini soal parfum dan outfit. */
const CoverPhoto = ({ number, style }) => (
  <Img src={staticFile(`${number}.webp`)} style={{ position: 'absolute', objectFit: 'contain', filter: 'drop-shadow(0 4px 7px rgba(45,22,12,.34))', ...style }} />
);
const CoverPhotos = ({ cover, pages, items, layout }) => {
  const top = layout === 'parfum' && pages.find((page) => page.includes(cover)).find((number) => items[number].kind === 'Atasan');
  if (!top) return <CoverPhoto number={cover} style={{ left: 170, top: 420, width: 560, height: 690, rotate: '-3deg' }} />;
  return (
    <>
      <CoverPhoto number={top} style={{ left: 60, top: 440, width: 500, height: 560, rotate: '-4deg' }} />
      <CoverPhoto number={cover} style={{ left: 530, top: 450, width: 300, height: 640, rotate: '3deg' }} />
    </>
  );
};

/** Satu slide carousel: judul, lalu halaman barang, lalu cara belinya. `layout` kategori = selalu kotak-kotak, dengan Kode Produk. */
export const Slide = ({ page, title, cover, pages, items, notes = {}, example, layout, palette = CAROUSEL_PALETTE }) => (
  <AbsoluteFill>
    <Cloth tint={PALETTES[palette].cloth} />
    {page === 0 && (
      <Page {...right}>
        <Cover title={title} size={fit(title, { max: 136, width: 800, em: 0.42 })} style={{ left: 20, right: 60, top: cover ? 96 : 440 }} />
        {cover && <CoverPhotos cover={cover} pages={pages} items={items} layout={layout} />}
      </Page>
    )}
    {page > 0 && page <= pages.length && (
      <Page {...left}>
        {layout === 'parfum' && <Cover title={notes[pages[page - 1].find((number) => isPerfume(items[number]))]} size={fit(Object.values(notes).flat(), { max: 82, width: 780, em: 0.4 })} style={{ left: 98, width: 780, top: 36, whiteSpace: 'nowrap' }} />}
        <Items numbers={pages[page - 1]} items={items} notes={notes} layout={layout} style={{ left: 118, top: 14, scale: '.86', transformOrigin: '0 0' }} />
      </Page>
    )}
    {page > pages.length && (
      <Page {...left}>
        <FindIt number={example} name={items[example].name} category={items[example].category} code={layout === 'kategori' ? items[example].code : undefined} price={priceText(items[example].price)} style={{ left: 100, top: 90 }} />
      </Page>
    )}
  </AbsoluteFill>
);
