// Ditempel ke halaman hashtag Creative Center lewat javascript_tool, di browser yang udah login TikTok:
// https://ads.tiktok.com/creative/creativeCenter/trends/hashtag?region=ID&period=30
// Milih filter Apparel & Accessories, buka semua baris, lalu baca. Nggak ngubah apa pun di akun.
// Tiap baris: urutan, hashtag, jumlah post, jumlah view, dan arah grafiknya (naik, turun, atau datar).
await (async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const main = document.querySelector('main');
  const byText = (re) => [...document.querySelectorAll('body *')].find((e) => !e.children.length && re.test(e.textContent.trim()));
  const input = document.querySelector('input[placeholder="Please select"]');
  if (!/Apparel/.test(input?.value || '')) {
    input?.click();
    await wait(1200);
    byText(/^Apparel & Accessories$/)?.click();
    await wait(3500);
  }
  if (!/Apparel/.test(input?.value || '')) return 'Filter Apparel & Accessories nggak kepasang';

  const rows = new Map();
  const read = () => {
    for (const link of main.querySelectorAll('a')) {
      if (!/See analytics/.test(link.textContent)) continue;
      let row = link;
      while (row && !/Posts/.test(row.innerText)) row = row.parentElement;
      const m = row?.innerText.replace(/\n+/g, '|').match(/^(\d+)\|#\s?([^|]+)\|.*?([\d.]+[KMB]?)\|Posts\|([\d.]+[KMB]?)\|Views/);
      if (!m) continue;
      const line = [...row.querySelectorAll('svg path')].map((p) => p.getAttribute('d') || '').find((d) => /^M 0,/.test(d));
      const y = [...(line || '').matchAll(/,(-?[\d.]+)/g)].map((v) => +v[1]);
      const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
      const diff = y.length > 9 ? avg(y.slice(0, 5)) - avg(y.slice(-5)) : 0;
      rows.set(+m[1], `${m[1]} #${m[2]} ${m[3]} post ${m[4]} view ${!y.length ? '?' : diff > 5 ? 'naik' : diff < -5 ? 'turun' : 'datar'}`);
    }
  };
  for (let i = 0, last = -1; i < 12 && rows.size !== last; i++) {
    last = rows.size;
    for (let y = main.scrollHeight - innerHeight * 3; y < main.scrollHeight + innerHeight; y += innerHeight / 2) {
      scrollTo(0, Math.max(0, y)); await wait(200); read();
    }
    const more = byText(/^View more$/i);
    if (more) { more.click(); await wait(1500); read(); }
  }
  const list = [...rows].sort((a, b) => a[0] - b[0]).map((r) => r[1]);
  const pages = [`${list.length} hashtag fashion, 30 hari terakhir`];
  for (let i = 0; i < list.length; i += 18) pages.push(list.slice(i, i + 18).join(' | '));
  return pages;
})()
