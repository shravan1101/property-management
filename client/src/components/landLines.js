// Land Lines: winding lines that answer the mouse.
//
// The idea: a survey of land that doesn't exist. Two dozen slow waves, all about
// the same length but each from its own direction, add up to gentle hills and
// hollows. The lines are drawn where the land is exactly at sea level, like a
// shore on a map. The shore is also pulled tight, as a soap film is, which wears
// every corner down. Those two rules give the whole pattern: lines can't cross,
// and every inlet ends in a round finger or closes into an island.
//
// The waves drift, so the shore is always moving a little. The lines also lie on
// a stretchy sheet: the pointer pushes the sheet aside, a quick move tugs it, and
// it springs back. The same seed always gives the same land.
//
// Try other seeds and settings in design/pattern.html.

// gap: between lines. flow: how flat (1) or round (0) they lie. reach: of the pointer.
const KINDS = {
  top: { seed: 12, gap: 26, flow: 0.5, reach: 95 },
  side: { seed: 6, gap: 32, flow: 0.3, reach: 105 },
  login: { seed: 1, gap: 36, flow: 0.4, reach: 130 },
};
const STEP = 1000 / 60;
const SMALLEST = 40; // no lines in a space narrower than this
const WAVES = 24;
const SCALE = Math.sqrt(2 / WAVES);
const DETAIL = 6; // points measured between one line and the next
const PULL = 3; // how hard the shore is pulled tight
const RISE = 0.9; // how hard the waves push back
const PACE = 0.07;
const SETTLE = 300; // steps before the first picture
const SHEET = 24; // the stretchy sheet is measured at points this far apart
const SPRING = 0.02;
const TENSION = 0.12;
const DAMPING = 0.9;
const PUSH = 5.6;
const TUG = 0.1;
const QUICKEST = 30; // a sudden jump of the pointer counts as no more than this

function random(seed) {
  let a = seed * 7919;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- One clock and one pointer for every set of lines on the page ----------
const all = new Set();
const pointer = { x: 0, y: 0, dx: 0, dy: 0, on: false };
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const themes = new MutationObserver(() => all.forEach((lines) => { lines.colour(); lines.draw(); }));
let ticket = 0;
let then = 0;
let owed = 0;

function move(event) {
  if (pointer.on) {
    const limit = (distance) => Math.max(-QUICKEST, Math.min(QUICKEST, distance));
    pointer.dx = limit(pointer.dx + event.clientX - pointer.x);
    pointer.dy = limit(pointer.dy + event.clientY - pointer.y);
  }
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.on = true;
}
const leave = () => { pointer.on = false; };
const lift = (event) => { if (event.pointerType !== 'mouse') leave(); };

// The browser stops calling this while the tab is hidden.
function frame(now) {
  owed = Math.min(owed + (then ? now - then : STEP), STEP * 4);
  then = now;
  if (owed >= STEP) {
    while (owed >= STEP) {
      owed -= STEP;
      all.forEach((lines) => lines.step());
      pointer.dx *= 0.5;
      pointer.dy *= 0.5;
    }
    all.forEach((lines) => lines.draw());
  }
  ticket = requestAnimationFrame(frame);
}

function run() {
  cancelAnimationFrame(ticket);
  then = 0;
  if (all.size && !still.matches) ticket = requestAnimationFrame(frame);
}

function listen(on) {
  const change = on ? 'addEventListener' : 'removeEventListener';
  window[change]('pointerdown', move, { passive: true });
  window[change]('pointermove', move, { passive: true });
  window[change]('pointerup', lift);
  window[change]('pointercancel', leave);
  document.documentElement[change]('pointerleave', leave);
  still[change]('change', run);
  if (on) themes.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  else themes.disconnect();
}

// ---------- One set of lines, filling the box its canvas is in ----------
export class LandLines {
  // shore: an edge ("top" or "bottom") where lines turn back instead of being cut off.
  // around: an element the lines flow around.
  constructor(canvas, { kind, shore, around }) {
    Object.assign(this, { canvas, shore, around, box: canvas.parentElement, options: KINDS[kind] });
    this.pen = canvas.getContext('2d');
    this.time = 0;
    this.hurry = 0;
    this.ready = false;
    this.shown = true;
    // Both observers also report once straight away, which draws the first picture.
    this.sizes = new ResizeObserver((entries) => (entries.some((e) => e.target === this.box) ? this.build() : this.reshape()));
    this.sizes.observe(this.box);
    if (around) this.sizes.observe(around);
    this.view = new IntersectionObserver(([entry]) => { this.shown = entry.isIntersecting; });
    this.view.observe(this.box);
    if (!all.size) listen(true);
    all.add(this);
    run();
  }

  stop() {
    this.sizes.disconnect();
    this.view.disconnect();
    all.delete(this);
    if (!all.size) listen(false);
    run();
  }

  setShore(shore) {
    if (shore === this.shore) return;
    this.shore = shore;
    this.reshape();
  }

  build() {
    const { width, height } = this.box.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const { seed, gap, flow } = this.options;
    const cell = gap / DETAIL;
    Object.assign(this, { width, height, cell });
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.pen.setTransform(scale, 0, 0, scale, 0, 0);
    this.ready = width >= SMALLEST && height >= SMALLEST;
    if (!this.ready) return;

    // Two cells spare on every side, so a pushed line never shows its end.
    this.cols = Math.ceil(width / cell) + 5;
    this.rows = Math.ceil(height / cell) + 5;
    const size = this.cols * this.rows;
    this.waters = new Float32Array(size);
    this.before = new Float32Array(size);
    this.links = new Int32Array(size * 4); // two neighbours for each crossing
    this.seen = new Uint8Array(size * 2);

    const next = random(seed);
    this.waves = Array.from({ length: WAVES }, () => {
      const k = (Math.PI / gap) * (0.5 + 0.65 * next());
      // Waves that run up and down make lines that run across.
      const turn = Math.PI * (0.5 + (next() - 0.5) * (1 - flow * 0.6));
      const wave = { kx: Math.cos(turn) * k, ky: Math.sin(turn) * k, start: next() * Math.PI * 2, speed: (0.12 + next() * 0.2) * (next() < 0.5 ? -1 : 1) };
      wave.sin = Float32Array.from({ length: this.rows }, (_, j) => Math.sin(wave.ky * j * cell));
      wave.cos = Float32Array.from({ length: this.rows }, (_, j) => Math.cos(wave.ky * j * cell));
      return wave;
    });
    this.raise();
    this.survey();
    this.land = this.waters.map((h) => Math.max(-1, Math.min(1, h)));
    for (let i = 0; i < SETTLE; i += 1) this.settle();

    this.across = Math.ceil(width / SHEET) + 3;
    this.down = Math.ceil(height / SHEET) + 3;
    const sheet = () => new Float32Array(this.across * this.down);
    this.sheet = { x: sheet(), y: sheet(), vx: sheet(), vy: sheet() };
    this.restless = false;
    this.colour();
    this.draw();
  }

  // The form grew or the edge changed: let the lines flow to their new places.
  reshape() {
    if (!this.ready) return;
    if (still.matches) this.build();
    else {
      this.raise();
      this.hurry = 40;
    }
  }

  // High ground that the lines flow around.
  raise() {
    const { shore, around, width, height, cols, rows, cell } = this;
    this.hill = null;
    if (!around && !shore) return;
    let [left, top, right, bottom] = [-999, -999, width + 999, 0];
    if (shore === 'bottom') [top, bottom] = [height, height + 999];
    if (around) {
      const box = this.box.getBoundingClientRect();
      const inner = around.getBoundingClientRect();
      [left, top, right, bottom] = [inner.left - box.left, inner.top - box.top, inner.right - box.left, inner.bottom - box.top];
    }
    const room = this.options.gap * (around ? 1 : 0.6);
    const clear = around ? this.options.gap * 0.45 : 0;
    this.hill = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j += 1) {
      for (let i = 0; i < cols; i += 1) {
        const x = (i - 2) * cell;
        const y = (j - 2) * cell;
        const away = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
        const near = Math.max(0, Math.min(1, 1 - (away - clear) / room));
        this.hill[j * cols + i] = 5 * near * near * (3 - 2 * near);
      }
    }
  }

  colour() {
    this.ink = getComputedStyle(this.box).getPropertyValue('--line').trim();
  }

  // Adds up the waves.
  survey() {
    const { waters, cols, rows, hill, cell } = this;
    if (hill) waters.set(hill);
    else waters.fill(0);
    const sin = new Float32Array(cols);
    const cos = new Float32Array(cols);
    for (const wave of this.waves) {
      const turn = wave.start + this.time * wave.speed;
      for (let i = 0; i < cols; i += 1) {
        sin[i] = Math.sin(wave.kx * i * cell + turn);
        cos[i] = Math.cos(wave.kx * i * cell + turn);
      }
      for (let j = 0, at = 0; j < rows; j += 1) {
        const c = wave.cos[j];
        const s = wave.sin[j];
        for (let i = 0; i < cols; i += 1, at += 1) waters[at] += (sin[i] * c + cos[i] * s) * SCALE;
      }
    }
  }

  // One step of the shore pulling itself tight against the waves.
  settle() {
    const { waters, cols, rows, land: old, before: land } = this;
    for (let j = 0, at = 0; j < rows; j += 1) {
      const above = j ? -cols : 0;
      const below = j < rows - 1 ? cols : 0;
      for (let i = 0; i < cols; i += 1, at += 1) {
        const h = old[at];
        const around = old[i ? at - 1 : at] + old[i < cols - 1 ? at + 1 : at] + old[at + above] + old[at + below] - 4 * h;
        const push = (RISE * waters[at]) / (1 + Math.abs(waters[at]) / 3);
        land[at] = h + PACE * (PULL * around + h - h * h * h + push);
      }
    }
    this.land = land;
    this.before = old;
  }

  // Finds where sea level crosses each cell and joins the crossings into lines.
  // A crossing is numbered by the cell edge it sits on.
  join() {
    const { land, cols, rows, links } = this;
    const upright = cols * rows;
    links.fill(-1);
    const link = (a, b) => {
      links[links[a * 2] < 0 ? a * 2 : a * 2 + 1] = b;
      links[links[b * 2] < 0 ? b * 2 : b * 2 + 1] = a;
    };
    for (let j = 0; j < rows - 1; j += 1) {
      for (let i = 0; i < cols - 1; i += 1) {
        const at = j * cols + i;
        const a = land[at] > 0;
        const b = land[at + 1] > 0;
        const c = land[at + cols + 1] > 0;
        const d = land[at + cols] > 0;
        if (a === b && b === c && c === d) continue;
        const top = at;
        const bottom = at + cols;
        const left = upright + at;
        const right = left + 1;
        if (a === c && b === d) {
          const middle = land[at] + land[at + 1] + land[at + cols] + land[at + cols + 1] > 0;
          if (middle === a) { link(top, right); link(bottom, left); } else { link(top, left); link(bottom, right); }
        } else {
          const edges = [];
          if (a !== b) edges.push(top);
          if (b !== c) edges.push(right);
          if (c !== d) edges.push(bottom);
          if (d !== a) edges.push(left);
          link(edges[0], edges[1]);
        }
      }
    }
  }

  // Where a crossing is, once the sheet has moved it.
  place(edge, point) {
    const { land, cols, rows, sheet, across, down, cell } = this;
    const upright = edge >= cols * rows;
    const at = upright ? edge - cols * rows : edge;
    const other = at + (upright ? cols : 1);
    const part = land[at] / (land[at] - land[other]);
    point[0] = ((at % cols) - 2 + (upright ? 0 : part)) * cell;
    point[1] = (Math.floor(at / cols) - 2 + (upright ? part : 0)) * cell;
    if (!this.restless) return;
    const u = Math.max(0, point[0] / SHEET + 1);
    const v = Math.max(0, point[1] / SHEET + 1);
    const i = Math.min(Math.floor(u), across - 2);
    const j = Math.min(Math.floor(v), down - 2);
    const fu = u - i;
    const fv = v - j;
    const k = j * across + i;
    const mix = (values) => (values[k] * (1 - fu) + values[k + 1] * fu) * (1 - fv) + (values[k + across] * (1 - fu) + values[k + across + 1] * fu) * fv;
    point[0] += mix(sheet.x);
    point[1] += mix(sheet.y);
  }

  draw() {
    if (!this.ready || !this.shown) return;
    const { pen, links, seen } = this;
    pen.clearRect(0, 0, this.width, this.height);
    this.join();
    seen.fill(0);
    pen.beginPath();
    const total = seen.length;
    // Lines that run off the edge first, then closed loops.
    for (let edge = 0; edge < total; edge += 1) if (links[edge * 2] >= 0 && links[edge * 2 + 1] < 0 && !seen[edge]) this.follow(edge);
    for (let edge = 0; edge < total; edge += 1) if (links[edge * 2] >= 0 && !seen[edge]) this.follow(edge);
    pen.strokeStyle = this.ink;
    pen.lineWidth = 1.5;
    pen.lineJoin = 'round';
    pen.stroke();
  }

  // Curves run through the middle of each step, which keeps them smooth.
  follow(start) {
    const { pen, links, seen } = this;
    const here = [0, 0];
    const ahead = [0, 0];
    const first = links[start * 2];
    const loop = links[start * 2 + 1] >= 0;
    let from = start;
    let edge = first;
    seen[start] = 1;
    this.place(start, here);
    this.place(edge, ahead);
    if (loop) pen.moveTo((here[0] + ahead[0]) / 2, (here[1] + ahead[1]) / 2);
    else pen.moveTo(here[0], here[1]);
    while (!seen[edge]) {
      seen[edge] = 1;
      const next = links[edge * 2] === from ? links[edge * 2 + 1] : links[edge * 2];
      here[0] = ahead[0];
      here[1] = ahead[1];
      if (next < 0) {
        pen.lineTo(here[0], here[1]);
        return;
      }
      this.place(next, ahead);
      pen.quadraticCurveTo(here[0], here[1], (here[0] + ahead[0]) / 2, (here[1] + ahead[1]) / 2);
      from = edge;
      edge = next;
    }
    if (loop) {
      const [x, y] = ahead;
      this.place(first, here);
      pen.quadraticCurveTo(x, y, (x + here[0]) / 2, (y + here[1]) / 2);
    }
  }

  step() {
    if (!this.ready || !this.shown) return;
    this.time += STEP / 1000;
    this.survey();
    for (let i = this.hurry > 0 ? 6 : 1; i > 0; i -= 1) this.settle();
    this.hurry -= 1;
    this.stretch();
  }

  // The pointer pushes the sheet, and the sheet springs back.
  stretch() {
    const { across, down } = this;
    const { x, y, vx, vy } = this.sheet;
    const { reach } = this.options;
    const box = this.box.getBoundingClientRect();
    const px = pointer.x - box.left;
    const py = pointer.y - box.top;
    const near = pointer.on && px > -reach && py > -reach && px < this.width + reach && py < this.height + reach;
    if (!near && !this.restless) return;

    for (let j = 0, at = 0; j < down; j += 1) {
      for (let i = 0; i < across; i += 1, at += 1) {
        const left = i ? at - 1 : at;
        const right = i < across - 1 ? at + 1 : at;
        const above = j ? at - across : at;
        const below = j < down - 1 ? at + across : at;
        let fx = -SPRING * x[at] + TENSION * (x[left] + x[right] + x[above] + x[below] - 4 * x[at]);
        let fy = -SPRING * y[at] + TENSION * (y[left] + y[right] + y[above] + y[below] - 4 * y[at]);
        if (near) {
          const dx = (i - 1) * SHEET - px;
          const dy = (j - 1) * SHEET - py;
          const far = Math.hypot(dx, dy);
          if (far < reach) {
            const strength = (1 - far / reach) ** 2;
            // Nothing at the very centre, so the sheet never tears there.
            const out = (PUSH * strength * Math.min(1, far / SHEET)) / (far || 1);
            fx += dx * out + TUG * strength * pointer.dx;
            fy += dy * out + TUG * strength * pointer.dy;
          }
        }
        vx[at] = (vx[at] + fx) * DAMPING;
        vy[at] = (vy[at] + fy) * DAMPING;
      }
    }
    let most = 0;
    for (let at = 0; at < x.length; at += 1) {
      x[at] += vx[at];
      y[at] += vy[at];
      most = Math.max(most, Math.abs(x[at]) + Math.abs(y[at]) + Math.abs(vx[at]) + Math.abs(vy[at]));
    }
    this.restless = near || most > 0.05;
  }
}
