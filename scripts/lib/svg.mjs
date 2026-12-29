// Shared drawing kit: palette, outlined lettering and path helpers.
// GitHub never loads fonts inside images, so all text is drawn as outlines.
import fs from 'node:fs';

const FONTS = JSON.parse(fs.readFileSync(new URL('../fonts/glyphs.json', import.meta.url), 'utf8'));
export const THEMES = JSON.parse(fs.readFileSync(new URL('../../config/theme.json', import.meta.url), 'utf8'));

export const round = (value) => +value.toFixed(1);
export const escapeXml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Repeatable pseudo-random numbers, so every build draws the same picture. */
export function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function layout(text, font, tracking) {
  const { glyphs, kern } = FONTS[font];
  let x = 0, d = '', previous = '';
  for (const char of String(text)) {
    const [advance, x0, y0, rest] = glyphs[char] ?? glyphs['?'];
    x += kern[previous + char] ?? 0;
    if (rest) d += `M${Math.round(x + x0)} ${y0}${rest}`;
    x += advance + tracking;
    previous = char;
  }
  return { d, width: x - (text === '' ? 0 : tracking) };
}

const trackingFor = (font) => (font === 'head' ? -20 : 0);

/** Width of a line of text, in the same units as the drawing. */
export const measure = (text, size, font = 'body') => (layout(text, font, trackingFor(font)).width * size) / 1000;

/** Text as an outline. tone: text, muted, signal, cyan. */
export function text(x, y, size, value, { font = 'body', tone = 'text', align = 'start', halo = false } = {}) {
  const { d, width } = layout(value, font, trackingFor(font));
  if (!d) return '';
  const scale = size / 1000;
  const left = x - width * scale * ({ start: 0, middle: 0.5, end: 1 })[align];
  const transform = `translate(${+left.toFixed(2)} ${+y.toFixed(2)}) scale(${+scale.toFixed(5)})`;
  const outline = halo ? `<path class="halo" stroke-width="${Math.round(6 / scale)}" d="${d}"/>` : '';
  return `<g transform="${transform}">${outline}<path class="f-${tone}" d="${d}"/></g>`;
}

export const points = (list) => `M${list.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}`;
export const line = (d, name = 'line', extra = '') => `<path class="${name}" d="${d}"${extra ? ` ${extra}` : ''}/>`;

/** Wrap a drawing as a stand-alone SVG for one theme. */
export function document(width, height, body, { theme, title, top = 0, css = '' }) {
  const c = THEMES[theme];
  const style = `.line,.edge,.cyan,.signal,.trace{fill:none;stroke-width:1.2;stroke-linejoin:round}`
    + `.line{stroke:${c.line}}.edge{stroke:${c.edge}}.cyan,.trace{stroke:${c.cyan}}.signal{stroke:${c.signal}}`
    + `.solid{fill:${c.background}}.node{fill:${c.background};stroke:${c.edge};stroke-width:1.4}.face{fill:${c.surface}}`
    + `.f-text{fill:${c.text}}.f-muted{fill:${c.muted}}.f-cyan{fill:${c.cyan}}.f-signal{fill:${c.signal}}`
    + `.halo{fill:none;stroke:${c.background};stroke-linejoin:round}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${round(top)} ${width} ${round(height)}" width="${width}" height="${round(height)}" role="img" aria-labelledby="t"><title id="t">${escapeXml(title)}</title><style>${style}${css}</style>${body}</svg>\n`;
}
