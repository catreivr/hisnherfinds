import { useEffect, useRef, useState } from 'react';
import Glass from './Glass.jsx';

const FILTERS = [['all', 'Semua'], ['Her', 'Her'], ['His', 'His']];

export default function Dock({ category, onCategory, query, onQuery }) {
  const [searching, setSearching] = useState(false);
  const dock = useRef(null);
  const input = useRef(null);
  const opener = useRef(null);

  // Di HP, keyboard menutupi elemen fixed di bawah layar. Angkat dock-nya setinggi keyboard.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return undefined;
    const lift = () => {
      const keyboard = window.innerHeight - viewport.height - viewport.offsetTop;
      dock.current.style.setProperty('--keyboard', keyboard > 80 ? `${-keyboard}px` : '0px');
    };
    viewport.addEventListener('resize', lift);
    viewport.addEventListener('scroll', lift);
    return () => {
      viewport.removeEventListener('resize', lift);
      viewport.removeEventListener('scroll', lift);
    };
  }, []);

  const open = () => {
    // Langsung ke DOM: iOS cuma membuka keyboard kalau focus() terjadi di dalam event ketukan.
    dock.current.dataset.mode = 'search';
    setSearching(true);
    input.current.focus();
  };
  const close = () => {
    setSearching(false);
    onQuery('');
    opener.current.focus({ preventScroll: true });
  };

  return (
    <search ref={dock} className="dock" data-mode={searching ? 'search' : 'browse'} aria-label="Filter dan pencarian produk">
      <Glass className="filters">
        <div className="options" role="group" aria-label="Kategori" inert={searching}>
          <span className="thumb" style={{ '--index': FILTERS.findIndex(([value]) => value === category) }} />
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={value === category} onClick={() => onCategory(value)}>{label}</button>
          ))}
        </div>
        <button type="button" className="icon close" aria-label="Tutup pencarian" inert={!searching} onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </Glass>
      <Glass className="finder">
        <button ref={opener} type="button" className="icon" aria-label="Cari produk" onClick={open}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        </button>
        <input
          ref={input}
          type="search"
          aria-label="Cari nama atau nomor produk"
          placeholder="Nama atau nomor"
          maxLength={120}
          autoComplete="off"
          enterKeyHint="search"
          tabIndex={searching ? 0 : -1}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </Glass>
    </search>
  );
}
