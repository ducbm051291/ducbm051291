import { textRows, textWidth } from './font.mjs';
import { PALETTE, SPRITES } from './sprites.mjs';

export const WIDTH = 480;
export const COLORS = {
  ink: '#140f2b', panel: '#251d4d', slot: '#352a6b', edge: '#fff6e0',
  text: '#fff6e0', dim: '#c3b8f0', gold: '#ffd166', green: '#5ee6a0',
};

export const escapeXml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const rect = (x, y, w, h, fill, attrs = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${attrs && ` ${attrs}`}/>`;

/** Draws rows of palette characters, merging horizontal runs into one path per colour. */
export function pixels(rows, x, y, scale, palette) {
  const paths = new Map();
  rows.forEach((row, rowIndex) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const width = run[0].length * scale;
      const step = `M${x + run.index * scale} ${y + rowIndex * scale}h${width}v${scale}h-${width}z`;
      paths.set(run[1], (paths.get(run[1]) ?? '') + step);
    }
  });
  return [...paths].map(([key, d]) => {
    if (!palette[key]) throw new Error(`Unknown palette key "${key}"`);
    return `<path fill="${palette[key]}" d="${d}"/>`;
  }).join('');
}

export function sprite(name, x, y, scale) {
  if (!SPRITES[name]) throw new Error(`Unknown sprite "${name}"`);
  return pixels(SPRITES[name], x, y, scale, PALETTE);
}

/** Pixel text. `maxWidth` makes overflow a build error instead of a clipped card. */
export function text(value, x, y, { scale = 2, fill = COLORS.text, anchor = 'start', maxWidth = WIDTH } = {}) {
  const width = textWidth(value, scale);
  if (width > maxWidth) throw new Error(`Text "${value}" is ${width}px wide, limit is ${maxWidth}px`);
  const offset = { start: 0, middle: Math.round(width / 2), end: width }[anchor];
  return pixels(textRows(value), x - offset, y, scale, { '#': fill });
}

/** Double-bordered window with notched corners, like a 16-bit menu. */
export const panel = (height) => [
  rect(4, 0, WIDTH - 8, height, COLORS.ink), rect(0, 4, WIDTH, height - 8, COLORS.ink),
  rect(8, 4, WIDTH - 16, height - 8, COLORS.edge), rect(4, 8, WIDTH - 8, height - 16, COLORS.edge),
  rect(8, 8, WIDTH - 16, height - 16, COLORS.panel),
].join('');

export const document = (height, title, body, css = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${height}" width="${WIDTH}" height="${height}" role="img" shape-rendering="crispEdges">` +
  `<title>${escapeXml(title)}</title>${css && `<style>${css}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>`}${body}</svg>\n`;
