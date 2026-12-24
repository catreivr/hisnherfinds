export default function ProductCard({ product, eager = false }) {
  const { number, name, category, url, image } = product;
  return (
    <li data-category={category}>
      <a className="product" href={url} target="_blank" rel="sponsored noopener" aria-label={`${name}, nomor ${number}. Buka di Shopee (tab baru)`}>
        <span className="tile">
          <span className="number">{number}</span>
          <img loading={eager ? 'eager' : 'lazy'} decoding="async" width="720" height="720" alt="" src={`${import.meta.env.BASE_URL}images/${image}`} />
          <span className="go"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5l7-7M4 2.5h5.5V8" /></svg></span>
        </span>
        <span className="name">{name}</span>
      </a>
    </li>
  );
}
