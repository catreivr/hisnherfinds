/* Pembiasan di tepi kaca. backdrop-filter: url() cuma jalan di Chromium; browser lain tetap pakai blur dari CSS. */
const SVG = 'http://www.w3.org/2000/svg';

export const canRefract = () =>
  Boolean(navigator.userAgentData?.brands.some(({ brand }) => brand === 'Chromium')) &&
  !matchMedia('(prefers-reduced-transparency: reduce)').matches;

function displacementMap(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const pixels = context.createImageData(width, height);
  const radius = height / 2;
  const bezel = radius * 0.8;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - Math.min(Math.max(x + 0.5, radius), width - radius);
      const dy = y + 0.5 - radius;
      const distance = Math.hypot(dx, dy) || 1;
      const edge = Math.max(radius - distance, 0);
      const strength = edge < bezel ? (1 - edge / bezel) ** 2 * 127 : 0;
      const i = (y * width + x) * 4;
      pixels.data[i] = 128 - (dx / distance) * strength;
      pixels.data[i + 1] = 128 - (dy / distance) * strength;
      pixels.data[i + 2] = 128;
      pixels.data[i + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

export function refract(element, id) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'lens');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<filter id="${id}" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" x="0" y="0">
    <feImage result="map" x="0" y="0" preserveAspectRatio="none"/>
    <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="blur"/>
    <feDisplacementMap in="blur" in2="map" scale="56" xChannelSelector="R" yChannelSelector="G" result="bent"/>
    <feColorMatrix in="bent" type="saturate" values="1.6"/>
  </filter>`;
  document.body.append(svg);
  const filter = svg.querySelector('filter');
  const image = svg.querySelector('feImage');
  let drawn = '';

  const observer = new ResizeObserver(() => {
    const width = Math.round(element.offsetWidth);
    const height = Math.round(element.offsetHeight);
    if (!width || !height || drawn === `${width}x${height}`) return;
    drawn = `${width}x${height}`;
    image.setAttribute('href', displacementMap(width, height));
    for (const node of [filter, image]) {
      node.setAttribute('width', width);
      node.setAttribute('height', height);
    }
    element.style.backdropFilter = `url(#${id})`;
  });
  observer.observe(element);

  return () => {
    observer.disconnect();
    element.style.backdropFilter = '';
    svg.remove();
  };
}
