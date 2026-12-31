// Ditempel ke halaman pencarian TikTok (tab Photo atau Videos) lewat javascript_tool. Cuma baca, nggak ngeklik apa pun.
// Hasilnya post 95 hari terakhir, urut dari view terbanyak: tanggal, view, save, persen save, akun, judul, link.
await (async () => {
  const find = (o, id, depth, seen) => {
    if (!o || typeof o !== 'object' || depth > 7 || seen.has(o)) return;
    seen.add(o);
    if (o.id === id && o.stats) return o;
    for (const k of Object.keys(o)) {
      if (k === 'stateNode' || k === '_owner' || k === 'ref') continue;
      let v; try { v = find(o[k], id, depth + 1, seen); } catch {}
      if (v) return v;
    }
  };
  const posts = new Map();
  for (const a of document.querySelectorAll('a[href*="/video/"],a[href*="/photo/"]')) {
    const m = a.pathname.match(/@([^/]+)\/(video|photo)\/(\d+)/);
    if (!m || posts.has(m[3])) continue;
    let item, el = a;
    for (let i = 0; i < 9 && el && !item; i++, el = el.parentElement) {
      const key = Object.keys(el).find((k) => k.startsWith('__reactFiber'));
      let f = key && el[key];
      for (let j = 0; j < 4 && f && !item; j++, f = f.return) item = find(f.memoizedProps, m[3], 0, new Set());
    }
    const view = +item?.stats?.playCount || 0, save = +item?.stats?.collectCount || 0;
    posts.set(m[3], { time: Number(BigInt(m[3]) >> 32n) * 1000, view, save, who: m[1], path: a.pathname,
      title: (item?.imagePost?.title || item?.desc || '').replace(/\s+/g, ' ').slice(0, 80) });
  }
  const recent = [...posts.values()].filter((p) => Date.now() - p.time < 95 * 864e5).sort((a, b) => b.view - a.view);
  return JSON.stringify([`${document.title} | ${posts.size} post, ${recent.length} dari 95 hari terakhir`,
    ...recent.slice(0, 12).map((p) => `${new Date(p.time + 252e5).toISOString().slice(0, 10)} | ${p.view} view | ${p.save} save | ${p.view ? (p.save / p.view * 100).toFixed(1) : 0}% | @${p.who} | ${p.title} | ${p.path}`)]);
})()
