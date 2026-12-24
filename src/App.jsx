import { useMemo, useRef, useState } from 'react';
import Dock from './components/Dock.jsx';
import ProductCard from './components/ProductCard.jsx';
import products from './data/products.json';
import { filterProducts } from './lib/search.js';

const TITLES = { all: 'Semua produk', Her: 'Her', His: 'His' };

export default function App() {
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const catalog = useRef(null);
  const results = useMemo(() => filterProducts(products, { category, query }), [category, query]);
  const title = !query.trim() ? TITLES[category] : category === 'all' ? 'Hasil pencarian' : `Hasil di ${category}`;
  const latest = useMemo(() => filterProducts(products, { category, query: '' }).slice(-10).reverse(), [category]);

  // Hasil baru selalu dibaca dari atas, sejauh apa pun orang sudah scroll.
  const showFromTop = () => requestAnimationFrame(() => {
    if (catalog.current.getBoundingClientRect().top < 0) catalog.current.scrollIntoView();
  });
  const changeCategory = (value) => { setCategory(value); showFromTop(); };
  const changeQuery = (value) => { setQuery(value); showFromTop(); };

  return (
    <>
      <header className="wrap">
        <a className="brand" href="./">
          <svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 0c1.7 9 5 12.3 14 14-9 1.7-12.3 5-14 14-1.7-9-5-12.3-14-14C9 12.3 12.3 9 14 0z" /></svg>
          hisnher
        </a>
      </header>
      <Dock category={category} onCategory={changeCategory} query={query} onQuery={changeQuery} />
      <main>
        <div className="intro">
          <div className="pitch wrap">
            <h1>Temuan buat sehari-hari.</h1>
            <p className="lede">Klik fotonya buat buka di Shopee. Semua link di sini link affiliate.</p>
          </div>
          <section aria-labelledby="latest-title" hidden={Boolean(query.trim())}>
            <div className="heading wrap"><h2 id="latest-title">Baru ditambahkan</h2></div>
            <ul className="rail">
              {latest.map((product, index) => <ProductCard key={product.number} product={product} eager={index < 5} />)}
            </ul>
          </section>
        </div>
        <section ref={catalog} className="catalog wrap" aria-labelledby="catalog-title">
          <div className="heading">
            <h2 id="catalog-title">{title}</h2>
            <p role="status">{results.length} produk</p>
          </div>
          {results.length > 0 ? (
            <ul className="grid">{results.map((product) => <ProductCard key={product.number} product={product} />)}</ul>
          ) : (
            <div className="empty">
              <p>Belum ada yang cocok{category === 'all' ? '' : ` di ${category}`}. Coba kata lain seperti tas, jaket, atau sepatu. Bisa juga nomor produknya.</p>
              <button type="button" onClick={() => { changeQuery(''); setCategory('all'); }}>Lihat semua produk</button>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
