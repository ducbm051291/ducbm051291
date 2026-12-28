import { ADVANCE } from './font.mjs';
import { COLORS, WIDTH, document, panel, rect, sprite, text } from './svg.mjs';

const GROUND = 196;
const RIDGES = [
  { fill: '#3a2d78', base: 150, points: [0, 24, 48, 20, 36, 60, 30, 12, 40, 26, 8] },
  { fill: '#2b2160', base: 176, points: [30, 12, 26, 44, 18, 8, 28, 50, 34, 14, 26] },
];
const STARS = [[24, 22], [56, 52], [112, 16], [150, 112], [36, 104], [214, 12], [262, 116], [300, 18], [338, 122], [372, 14], [412, 78], [466, 12], [452, 96], [96, 122]];

/** Stepped mountain silhouette, interpolated between height points on an 8px grid. */
function ridge({ fill, base, points }) {
  const span = WIDTH / (points.length - 1);
  return Array.from({ length: WIDTH / 8 }, (_, i) => {
    const position = (i * 8) / span;
    const left = Math.floor(position);
    const height = points[left] + (points[left + 1] - points[left]) * (position - left);
    const top = base - Math.round(height / 8) * 8;
    return rect(i * 8, top, 8, GROUND - top, fill);
  }).join('');
}

function scenery() {
  const sky = ['#17123a', '#1f1850', '#2a1f63', '#3d2a75', '#5a3a85'].map((fill, i) => rect(0, i * 40, WIDTH, 40, fill)).join('');
  const stars = STARS.map(([x, y], i) => rect(x, y, 4, 4, COLORS.text, `class="star" style="animation-delay:-${(i * 0.7).toFixed(1)}s"`)).join('');
  const moon = rect(424, 20, 24, 40, '#ffe9b0') + rect(416, 28, 40, 24, '#ffe9b0') + rect(428, 32, 8, 8, '#e8c888') + rect(440, 44, 4, 4, '#e8c888');
  const ground = rect(0, GROUND, WIDTH, 8, '#35b878') + rect(0, GROUND + 8, WIDTH, 32, '#1d5a4a') +
    [20, 92, 170, 236, 310, 388, 446].map((x, i) => rect(x, GROUND + 16 + (i % 2) * 8, 12, 4, '#2a7a5e')).join('');
  const trees = sprite('tree', -10, GROUND - 48, 4) + sprite('tree', 30, GROUND - 36, 3) + sprite('tree', 444, GROUND - 48, 4);
  return sky + stars + moon + RIDGES.map(ridge).join('') + ground + trees;
}

function dialogueBox(line) {
  const width = line.length * ADVANCE * 2;
  const top = 232;
  const cover = `<g clip-path="url(#line)"><g class="cover">${rect(28, top + 22, width, 20, COLORS.panel)}${rect(28, top + 24, 8, 14, COLORS.gold)}</g></g>`;
  return `<defs><clipPath id="line"><rect x="28" y="${top + 20}" width="${width}" height="24"/></clipPath></defs>` +
    `<g transform="translate(0 ${top})">${panel(64)}</g>` + text(line, 28, top + 24, { maxWidth: WIDTH - 72 }) + cover +
    rect(444, top + 36, 12, 4, COLORS.gold, 'class="next"') + rect(448, top + 40, 4, 4, COLORS.gold, 'class="next"');
}

export function heroCard({ name, role, dialogue }, { level }) {
  const steps = dialogue.length;
  const css = '.star{animation:twinkle 4s steps(2) infinite}@keyframes twinkle{50%{opacity:.25}}' +
    '.idle{animation:bob 1.2s steps(1) infinite}@keyframes bob{50%{transform:translateY(4px)}}' +
    '.hop{animation:hop 1.8s steps(6) infinite}@keyframes hop{0%,60%,100%{transform:none}80%{transform:translateY(-16px)}}' +
    '.fa,.fb{animation:flick .6s steps(1) infinite}.fb{opacity:0;animation-delay:-.3s}@keyframes flick{0%{opacity:1}50%{opacity:0}}' +
    `.cover{transform:translateX(${steps * ADVANCE * 2}px);animation:type ${(steps * 0.07).toFixed(2)}s steps(${steps}) .6s backwards}@keyframes type{from{transform:none}}` +
    '.next{animation:twinkle 1s steps(1) infinite}';
  const shadow = (x, w) => rect(x, GROUND + 4, w, 4, '#1d7a5a');
  const body = scenery() +
    text(name, WIDTH / 2 + 4, 34, { scale: 6, fill: COLORS.ink, anchor: 'middle' }) +
    text(name, WIDTH / 2, 30, { scale: 6, fill: COLORS.gold, anchor: 'middle' }) +
    text(`LV ${level} ${role}`, WIDTH / 2, 86, { anchor: 'middle' }) +
    shadow(120, 48) + `<g class="idle">${sprite('hero', 116, GROUND - 60, 4)}</g>` +
    `<g class="fa">${sprite('fireA', 216, GROUND - 28, 4)}</g><g class="fb">${sprite('fireB', 216, GROUND - 28, 4)}</g>` +
    shadow(332, 40) + `<g class="hop">${sprite('slime', 328, GROUND - 28, 4)}</g>` + dialogueBox(dialogue);
  return document(296, `${name}, level ${level} ${role}. ${dialogue}`, body, css);
}

const heading = (label) => text(`> ${label}`, 24, 24, { fill: COLORS.gold });

export function statusCard(config, player) {
  const segments = 20;
  const filled = Math.max(1, Math.floor(player.progress * segments));
  const bar = Array.from({ length: segments }, (_, i) => rect(66 + i * 19, 86, 15, 14, i < filled ? COLORS.green : COLORS.slot)).join('');
  const stats = [
    ['Contributions', player.contributions, '1 year'], ['Pull requests', player.pullRequests, 'public'],
    ['Stars', player.stars, 'earned'], ['Followers', player.followers, 'party'],
  ];
  const rows = stats.map(([label, value, note], i) => {
    const y = 150 + i * 26;
    return text(label, 24, y) + text(String(value), 300, y, { fill: COLORS.gold, anchor: 'end' }) + text(note, 456, y, { fill: COLORS.dim, anchor: 'end' });
  }).join('');
  const body = panel(264) + heading('Status') +
    text(`LV ${player.level}`, 24, 54, { fill: COLORS.green }) + text(`Class: ${config.class}`, 456, 54, { anchor: 'end' }) +
    text('XP', 24, 86) + bar + text(`Next level in ${player.daysLeft} days`, 24, 112, { fill: COLORS.dim }) +
    rect(24, 136, 432, 2, COLORS.slot) + rows;
  return document(264, statusSummary(config, player), body);
}

export const statusSummary = (config, player) =>
  `Status: level ${player.level} ${config.class}, ${player.contributions} contributions in the last year, ${player.pullRequests} public pull requests, stars: ${player.stars}, followers: ${player.followers}`;

export function inventoryCard({ inventory }) {
  const height = 54 + Math.ceil(inventory.length / 3) * 98 + 8;
  const slots = inventory.map(({ label, item }, i) => {
    const x = 24 + (i % 3) * 148;
    const y = 50 + Math.floor(i / 3) * 98;
    return rect(x, y, 136, 88, COLORS.ink) + rect(x + 4, y + 4, 128, 80, COLORS.slot) +
      sprite(item, x + 44, y + 12, 4) + text(label, x + 68, y + 65, { anchor: 'middle', maxWidth: 124 });
  }).join('');
  return document(height, `Inventory: ${inventory.map((i) => i.label).join(', ')}`, panel(height) + heading('Inventory') + slots);
}

export function questCard({ title, detail }) {
  const body = panel(84) + sprite('scroll', 24, 18, 4) + text(title, 88, 22, { fill: COLORS.gold, maxWidth: 340 }) +
    text(detail, 88, 48, { maxWidth: 340 }) + text('>', 446, 35, { fill: COLORS.green });
  return document(84, `Quest: ${title}. ${detail}`, body);
}
