// Draws the line artwork: node design/make-art.mjs
// The same seed always gives the same drawing. Drawings that change colour with
// the theme go straight into the pages, between <!--art:name--> and <!--/art-->.
// The sample property pictures are saved in assets/, and the drawings the website
// uses in client/src/assets/.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const r = (n) => Math.round(n * 10) / 10;
const points = (list) => list.map(([x, y]) => `${r(x)} ${r(y)}`).join('L');
const line = (...list) => `M${points(list)}`;
const shape = (...list) => `M${points(list)}z`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const draw = (kind, d) => `<path class="${kind}" d="${d}"/>`;

function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A house seen from one corner, with a tiled roof.
function house(cx, cy, s, { wide = 5, deep = 4, tall = 2.5, roof = 2, storeys = 1 } = {}) {
  const at = (x, y, z) => [cx + (x - y) * 0.866 * s, cy + (x + y - wide - deep) * 0.5 * s - z * s];
  const high = tall * storeys;
  const ridge = [at(0, deep / 2, high + roof), at(wide, deep / 2, high + roof)];
  const eaves = [at(0, deep, high), at(wide, deep, high)];
  const front = (u, z) => at(u * wide, deep, z);
  const side = (v, z) => at(wide, deep - v * deep, z);
  const quad = (face, a, b, low, top) => shape(face(a, low), face(b, low), face(b, top), face(a, top));

  const tiles = [];
  for (let i = 1; i < 6; i += 1) tiles.push(line(mix(eaves[0], ridge[0], i / 6), mix(eaves[1], ridge[1], i / 6)));
  const panes = [];
  const bars = [];
  for (let floor = 0; floor < storeys; floor += 1) {
    const z = floor * tall;
    for (const u of floor ? [0.12, 0.41, 0.7] : [0.12, 0.7]) {
      panes.push(quad(front, u, u + 0.18, z + 0.9, z + 1.9));
      bars.push(line(front(u + 0.09, z + 0.9), front(u + 0.09, z + 1.9)));
    }
    panes.push(quad(side, 0.36, 0.64, z + 0.9, z + 1.9));
    bars.push(line(side(0.5, z + 0.9), side(0.5, z + 1.9)));
  }
  return [
    draw('paper', quad(front, 0, 1, 0, high)),
    draw('two', shape(side(0, 0), side(1, 0), side(1, high), ridge[1], side(0, high))),
    draw('one', shape(eaves[0], eaves[1], ridge[1], ridge[0])),
    draw('ink', panes.join('')),
    draw('pane', bars.join('')),
    draw('one', quad(front, 0.42, 0.58, 0, 1.8)),
    draw('line', tiles.join('')),
  ].join('');
}

// Buildings side by side. Some windows are lit.
function skyline(seed, width, height, { step = 26, low = 0.35, ground = 0 } = {}) {
  const next = random(seed);
  const base = height - ground;
  const kinds = ['paper', 'two', 'ink', 'paper', 'one'];
  const out = [];
  let x = 0;
  let n = Math.floor(next() * kinds.length);
  while (x < width) {
    const w = Math.min(step * (0.8 + next() * 0.9), width - x);
    if (w < step * 0.45) break;
    const rise = Math.sin(((x + w / 2) / width) * Math.PI);
    const h = base * (low + (0.86 - low) * rise * (0.55 + next() * 0.45));
    const top = base - h;
    const kind = kinds[n % kinds.length];
    const roof = Math.floor(next() * 4);
    if (roof === 0) out.push(draw(kind, shape([x, top], [x + w / 2, top - w * 0.45], [x + w, top])));
    if (roof === 1) out.push(draw('line', line([x + w / 2, top], [x + w / 2, top - w * 0.7])));
    if (roof === 2) out.push(draw(kind, shape([x + w * 0.2, top], [x + w * 0.2, top - w * 0.22], [x + w * 0.8, top - w * 0.22], [x + w * 0.8, top])));
    out.push(draw(kind, shape([x, base], [x, top], [x + w, top], [x + w, base])));

    const columns = Math.max(2, Math.round(w / (step * 0.3)));
    const cell = w / (columns + 0.5);
    const lit = [];
    const dark = [];
    for (let y = top + cell * 0.6; y + cell < base; y += cell * 1.35) {
      for (let c = 0; c < columns; c += 1) {
        const left = x + cell * (0.5 + c);
        const box = shape([left, y], [left + cell * 0.5, y], [left + cell * 0.5, y + cell * 0.7], [left, y + cell * 0.7]);
        (next() < 0.3 ? lit : dark).push(box);
      }
    }
    const light = kind === 'ink' || kind === 'two';
    out.push(draw(light ? 'dim' : 'solid', dark.join('')), draw(light ? 'glow' : 'glow edge', lit.join('')));
    x += w;
    n += 1 + Math.floor(next() * 2);
  }
  return out.join('');
}

// A globe with houses standing on it.
function globe(cx, cy, size) {
  const tilt = 0.42;
  const turn = -0.35;
  const project = (lat, lon) => {
    const x = Math.cos(lat) * Math.sin(lon + turn);
    const y = Math.sin(lat);
    const z = Math.cos(lat) * Math.cos(lon + turn);
    return [cx + x * size, cy - (y * Math.cos(tilt) - z * Math.sin(tilt) * -1) * size, y * Math.sin(-tilt) * -1 + z * Math.cos(tilt)];
  };
  const visible = (list) => {
    let d = '';
    let pen = false;
    for (const [x, y, z] of list) {
      if (z < 0) pen = false;
      else {
        d += `${pen ? 'L' : 'M'}${r(x)} ${r(y)}`;
        pen = true;
      }
    }
    return d;
  };
  const arc = (from, to, each) => Array.from({ length: 41 }, (_, i) => each(from + ((to - from) * i) / 40));
  let grid = '';
  for (let lat = -60; lat <= 60; lat += 30) grid += visible(arc(-Math.PI, Math.PI, (lon) => project((lat * Math.PI) / 180, lon)));
  for (let lon = 0; lon < 360; lon += 30) grid += visible(arc(-Math.PI / 2, Math.PI / 2, (lat) => project(lat, (lon * Math.PI) / 180)));

  const small = [-58, -24, 8, 41, 70].map((angle, i) => {
    const w = [13, 11, 16, 11, 13][i] * (size / 70);
    const h = w * [0.9, 1.7, 1.1, 1.9, 0.9][i];
    const put = (d, kind) => `<path class="${kind}" transform="rotate(${angle} ${cx} ${cy}) translate(${cx} ${cy - size})" d="${d}"/>`;
    return put(shape([-w / 2, 1], [-w / 2, -h], [0, -h - w * 0.55], [w / 2, -h], [w / 2, 1]), i % 2 ? 'paper' : 'one')
      + put(shape([-w * 0.14, 0], [-w * 0.14, -h * 0.5], [w * 0.14, -h * 0.5], [w * 0.14, 0]), 'ink');
  });
  return `<circle class="line" cx="${cx}" cy="${cy}" r="${size}"/>${draw('line', grid)}${small.join('')}`;
}

const inline = (width, height, body, fit = 'xMidYMax meet') =>
  `<svg class="art" viewBox="0 0 ${width} ${height}" preserveAspectRatio="${fit}" aria-hidden="true">${body}</svg>`;

const drawings = {
  house: inline(200, 150, draw('ground', line([6, 128], [194, 128]) + line([30, 136], [170, 136]) + line([62, 144], [138, 144])) + house(100, 130, 15)),
  skyline: inline(200, 150, skyline(11, 200, 150)),
  globe: inline(200, 150, globe(100, 118, 70)),
  login: inline(900, 620, skyline(29, 900, 620, { step: 92, low: 0.3 }), 'xMidYMax slice'),
};

// ---------- Pages ----------
for (const name of readdirSync(here('.')).filter((file) => file.endsWith('.html'))) {
  const page = readFileSync(here(name), 'utf8');
  const filled = page.replace(/<!--art:([a-z]+)-->[\s\S]*?<!--\/art-->/g, (all, art) => `<!--art:${art}-->${drawings[art]}<!--/art-->`);
  if (filled !== page) writeFileSync(here(name), filled);
}

// ---------- Website ----------
mkdirSync(here('../client/src/assets/art/'), { recursive: true });
for (const [name, svg] of Object.entries(drawings)) writeFileSync(here(`../client/src/assets/art/${name}.svg`), `${svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')}\n`);

// ---------- Sample property pictures ----------
const STYLE = `<style>path{stroke:#242424;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.paper{fill:#fffaf0}.one,.glow{fill:#ffbe18}.two{fill:#7e5cb7}.ink,.solid{fill:#242424}.dim{fill:#fffaf0;opacity:.55}.line{fill:none}.pane{fill:none;stroke:#fffaf0}.solid,.dim,.glow{stroke:none}</style>`;
const picture = (name, back, ground, body) => writeFileSync(
  here(`assets/${name}.svg`),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">${STYLE}<g stroke="none"><rect width="360" height="220" fill="${back}"/><rect y="176" width="360" height="44" fill="${ground}"/></g>${body}</svg>\n`,
);

// Round trees: rings inside rings.
const tree = (x, y, size, kind) => `<path class="line" d="M${x} ${y}v${-size * 1.4}"/><circle class="${kind}" stroke="#242424" stroke-width="2" cx="${x}" cy="${r(y - size * 1.9)}" r="${size}"/><circle class="line" stroke="#242424" stroke-width="1.5" cx="${x}" cy="${r(y - size * 1.9)}" r="${r(size * 0.55)}"/>`;

picture('house', '#e4d9f3', '#d9cfb0', tree(52, 186, 20, 'one') + house(186, 200, 19) + tree(326, 192, 15, 'paper'));
picture('apartment', '#ffd978', '#d9cfb0', house(180, 206, 15, { wide: 5, deep: 4, tall: 2.4, roof: 1.2, storeys: 3 }) + tree(56, 196, 15, 'paper'));
picture('garden', '#dfe5c3', '#b9c48f', [34, 84, 276, 326].map((x, i) => tree(x, 196 + (i % 2) * 8, 15 + (i % 3) * 4, i % 2 ? 'one' : 'paper')).join('') + house(180, 200, 17));
picture('commercial', '#f6d9c8', '#d9cfb0',
  draw('paper', shape([56, 190], [56, 70], [304, 70], [304, 190])) + draw('two', shape([56, 70], [56, 44], [304, 44], [304, 70]))
  + Array.from({ length: 8 }, (_, i) => draw(i % 2 ? 'paper' : 'one', shape([56 + i * 31, 82], [87 + i * 31, 82], [84 + i * 33 - i * 2 + 3, 106], [53 + i * 31 + 3, 106]))).join('')
  + draw('ink', shape([74, 120], [142, 120], [142, 172], [74, 172]) + shape([218, 120], [286, 120], [286, 172], [218, 172])) + draw('one', shape([158, 120], [202, 120], [202, 190], [158, 190])) + draw('line', line([180, 120], [180, 190])));
picture('interior', '#efe8d3', '#cdbf97',
  draw('paper', shape([122, 30], [238, 30], [238, 122], [122, 122])) + draw('line', line([180, 30], [180, 122]) + line([122, 76], [238, 76]))
  + draw('two', shape([64, 186], [64, 130], [92, 130], [92, 150], [244, 150], [244, 130], [272, 130], [272, 186])) + draw('line', line([168, 150], [168, 186]))
  + draw('one', shape([298, 84], [306, 58], [326, 58], [334, 84])) + draw('line', line([316, 84], [316, 186]) + line([302, 186], [330, 186])));

// Contour lines around two low hills.
const land = [];
for (let level = 1; level < 9; level += 1) {
  const ring = Array.from({ length: 61 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    const wobble = 1 + 0.16 * Math.sin(a * 3 + level * 0.25) + 0.09 * Math.cos(a * 2 - 1);
    return [196 + Math.cos(a) * level * 27 * wobble, 112 + Math.sin(a) * level * 15 * wobble];
  });
  land.push(line(...ring));
}
writeFileSync(here('assets/land.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220">${STYLE}<g stroke="none"><rect width="360" height="220" fill="#dfe5c3"/></g><g opacity=".45">${draw('line', land.join(''))}</g>${draw('one', shape([92, 150], [150, 72], [268, 84], [290, 158]))}${draw('line', line([121, 111], [279, 121]))}${[[92, 150], [150, 72], [268, 84], [290, 158]].map(([x, y]) => draw('two', shape([x - 4, y], [x - 4, y - 20], [x + 4, y - 20], [x + 4, y]))).join('')}</svg>\n`);

// No photo yet: an outline that suits every theme.
const none = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220"><style>path{fill:none!important;stroke:#8b8272;stroke-width:2;stroke-linejoin:round}.ink,.pane{stroke-width:1.5}</style>${house(180, 176, 16)}</svg>\n`;
for (const place of ['assets/none.svg', '../client/src/assets/none.svg']) writeFileSync(here(place), none);
