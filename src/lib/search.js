// Nama produk di sheet kebanyakan bahasa Inggris, orang nyarinya pakai bahasa Indonesia.
const GROUPS = [
  [['tas', 'bag'], ['bag', 'totebag', 'tote', 'pouch']],
  [['sepatu', 'shoes'], ['loafer', 'heels', 'flats', 'mules', 'nike', 'nb', 'cavasso', 'piata']],
  [['jam', 'watch'], ['alexandre christie', 'casio', 'parlent']],
  [['celana', 'pants'], ['pant', 'jeans', 'legging', 'skort']],
  [['topi', 'hat'], ['cap']],
  [['jaket', 'jacket'], ['jaket', 'jacket', 'outer', 'blazer', 'tracksuit']],
  [['rok', 'skirt'], ['skirt', 'skort']],
  [['baju', 'atasan', 'kaos'], ['top', 'tee', 'shirt', 'kemeja', 'blouse', 'tunik', 'knit', 'dress', 'blazer', 'beskap']],
  [['lebaran'], ['gamis', 'tunik', 'koko', 'mukena', 'brukat', 'beskap']],
  [['kemeja'], ['shirt']],
  [['perhiasan', 'jewelry'], ['jewelry', 'earrings', 'bangle', 'brooch']],
  [['anting'], ['earrings']],
  [['gelang'], ['bangle']],
  [['bros'], ['brooch']],
  [['botol', 'minum'], ['tumbler']],
  [['payung'], ['umbrella']],
  [['dompet'], ['card holder']],
  [['kipas'], ['fan']],
  [['sisir'], ['brush']],
  [['jepit'], ['hair claw']],
  [['parfum'], ['perfume']],
  [['earphone', 'headset'], ['headphone', 'wired']],
  [['hujan'], ['rain coat', 'umbrella', 'waterproof']],
  [['coklat', 'cokelat'], ['brown', 'coffee']],
  [['hitam'], ['black']],
  [['abu'], ['grey']],
  [['emas'], ['gold']],
  [['perak'], ['silver']],
];

const wholeWord = (terms) => new RegExp(`\\b(?:${terms.join('|')})s?\\b`, 'i');
const SYNONYMS = GROUPS.map(([keys, terms]) => ({ keys, pattern: wholeWord(terms) }));

function matchesWord(name, word) {
  if (name.toLowerCase().includes(word)) return true;
  return SYNONYMS.some(({ keys, pattern }) =>
    keys.some((key) => key === word || (word.length >= 3 && key.startsWith(word))) && pattern.test(name));
}

export function filterProducts(products, { category, query }) {
  const text = query.trim().toLowerCase();
  const number = text.match(/^#?\s*(\d+)$/)?.[1];
  const words = text.split(/\s+/).filter(Boolean);

  return products.filter((product) => {
    if (category !== 'all' && product.category !== category && product.category !== 'Both') return false;
    if (number) return product.number === Number(number);
    return words.every((word) => matchesWord(product.name, word));
  });
}

/** Barang terbaru di tab yang dibuka. Tab Her dan His cuma nampilin punyanya sendiri, barang Both tetap ada di daftar bawahnya. */
export function latestProducts(products, category, count = 10) {
  return products.filter((product) => category === 'all' || product.category === category).slice(-count).reverse();
}
