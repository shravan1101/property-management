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
// Use: <div class="lines" data-lines="top | side | login" aria-hidden="true"></div>
(() => {
  // gap: between lines. flow: how flat (1) or round (0) they lie. lean: 1 is upright.
  const KINDS = {
    top: { seed: 12, gap: 26, flow: 0.5, lean: 0, speed: 1, reach: 95, push: 1 },
    side: { seed: 6, gap: 32, flow: 0.3, lean: 0, speed: 1, reach: 105, push: 1 },
    login: { seed: 1, gap: 36, flow: 0.4, lean: 0, speed: 1, reach: 130, push: 1 },
  };
  const STEP = 1000 / 60;
  const WAVES = 24;
  const SCALE = Math.sqrt(2 / WAVES);
  const DETAIL = 6; // points measured between one line and the next
  const PULL = 3; // how hard the shore is pulled tight
  const RISE = 0.9; // how hard the waves push back
  const PACE = 0.07;
  const SETTLE = 300; // steps before the first picture
  const SHEET = 24; // and the stretchy sheet at these
  const SPRING = 0.02;
  const TENSION = 0.12;
  const DAMPING = 0.9;
  const PUSH = 5.6;
  const TUG = 0.1;
  const QUICKEST = 30; // a sudden jump of the pointer counts as no more than this

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, dx: 0, dy: 0, on: false };

  function random(seed) {
    let a = seed * 7919;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class Lines {
    constructor(box) {
      this.box = box;
      this.options = { ...KINDS[box.dataset.lines] };
      this.form = box.closest('.login-form')?.querySelector('form'); // the lines flow around it
      this.canvas = box.appendChild(document.createElement('canvas'));
      this.pen = this.canvas.getContext('2d');
      this.time = 0;
      const watch = new ResizeObserver(() => this.build());
      watch.observe(box);
      if (this.form) watch.observe(this.form); // it grows when it shows a message
      this.build();
    }

    set(options) {
      Object.assign(this.options, options);
      if (['seed', 'gap', 'flow', 'lean'].some((name) => name in options)) this.build();
    }

    build() {
      const { width, height } = this.box.getBoundingClientRect();
      const scale = Math.min(devicePixelRatio || 1, 2);
      const cell = this.options.gap / DETAIL;
      this.cell = cell;
      this.width = width;
      this.height = height;
      this.canvas.width = Math.round(width * scale);
      this.canvas.height = Math.round(height * scale);
      this.pen.setTransform(scale, 0, 0, scale, 0, 0);

      // Two cells spare on every side, so a pushed line never shows its end.
      this.cols = Math.ceil(width / cell) + 5;
      this.rows = Math.ceil(height / cell) + 5;
      const size = this.cols * this.rows;
      this.land = new Float32Array(size);
      this.waters = new Float32Array(size);
      this.before = new Float32Array(size);
      this.links = new Int32Array(size * 4); // two neighbours for each crossing
      this.seen = new Uint8Array(size * 2);

      const { seed, gap, flow, lean } = this.options;
      const next = random(seed);
      this.waves = Array.from({ length: WAVES }, () => {
        const k = (Math.PI / gap) * (0.5 + 0.65 * next());
        // Waves that run up and down make lines that run across.
        const turn = Math.PI * (0.5 + lean / 2 + (next() - 0.5) * (1 - flow * 0.6));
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
      this.sheet = ['x', 'y', 'vx', 'vy'].reduce((all, name) => ({ ...all, [name]: new Float32Array(this.across * this.down) }), {});
      this.restless = false;
      this.colour();
      this.draw();
    }

    // High ground, which the lines flow around: under the form, and along any edge
    // named in data-shore, so lines turn back there instead of being cut off.
    raise() {
      this.hill = null;
      const shore = this.box.dataset.shore;
      if (!this.form && !shore) return;
      const box = this.box.getBoundingClientRect();
      const form = this.form?.getBoundingClientRect();
      let [left, top, right, bottom] = [-999, -999, this.width + 999, 0];
      if (shore === 'bottom') [top, bottom] = [this.height, this.height + 999];
      if (form) [left, top, right, bottom] = [form.left - box.left, form.top - box.top, form.right - box.left, form.bottom - box.top];
      const room = this.options.gap * (form ? 1 : 0.6);
      const clear = form ? this.options.gap * 0.45 : 0;
      this.hill = new Float32Array(this.cols * this.rows);
      for (let j = 0; j < this.rows; j += 1) {
        for (let i = 0; i < this.cols; i += 1) {
          const x = (i - 2) * this.cell;
          const y = (j - 2) * this.cell;
          const away = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
          const near = Math.max(0, Math.min(1, 1 - (away - clear) / room));
          this.hill[j * this.cols + i] = 5 * near * near * (3 - 2 * near);
        }
      }
    }

    colour() {
      this.ink = getComputedStyle(this.box).getPropertyValue('--line').trim();
    }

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
      const { waters, cols, rows } = this;
      const old = this.land;
      const land = this.before;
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
      const { land, cols, rows, sheet, across, cell } = this;
      const upright = edge >= cols * rows;
      const at = upright ? edge - cols * rows : edge;
      const other = at + (upright ? cols : 1);
      const part = land[at] / (land[at] - land[other]);
      let x = ((at % cols) - 2 + (upright ? 0 : part)) * cell;
      let y = (Math.floor(at / cols) - 2 + (upright ? part : 0)) * cell;
      if (this.restless) {
        const u = Math.max(0, x / SHEET + 1);
        const v = Math.max(0, y / SHEET + 1);
        const i = Math.min(Math.floor(u), across - 2);
        const j = Math.min(Math.floor(v), this.down - 2);
        const fu = u - i;
        const fv = v - j;
        const k = j * across + i;
        const mix = (values) => (values[k] * (1 - fu) + values[k + 1] * fu) * (1 - fv) + (values[k + across] * (1 - fu) + values[k + across + 1] * fu) * fv;
        const dx = mix(sheet.x);
        y += mix(sheet.y);
        x += dx;
      }
      point[0] = x;
      point[1] = y;
    }

    draw() {
      const { pen, links, seen } = this;
      pen.clearRect(0, 0, this.width, this.height);
      if (this.width < 40 || this.height < 40) return;
      this.join();
      seen.fill(0);
      const here = [0, 0];
      const ahead = [0, 0];
      pen.beginPath();
      const follow = (start) => {
        const first = links[start * 2];
        const loop = links[start * 2 + 1] >= 0;
        let from = start;
        let edge = first;
        seen[start] = 1;
        this.place(start, here);
        this.place(edge, ahead);
        // Curves run through the middle of each step, which keeps them smooth.
        if (loop) pen.moveTo((here[0] + ahead[0]) / 2, (here[1] + ahead[1]) / 2);
        else pen.moveTo(here[0], here[1]);
        while (edge >= 0 && !seen[edge]) {
          seen[edge] = 1;
          const next = links[edge * 2] === from ? links[edge * 2 + 1] : links[edge * 2];
          here[0] = ahead[0];
          here[1] = ahead[1];
          if (next < 0) { pen.lineTo(here[0], here[1]); return; }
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
      };
      const total = seen.length;
      for (let edge = 0; edge < total; edge += 1) if (links[edge * 2] >= 0 && links[edge * 2 + 1] < 0 && !seen[edge]) follow(edge);
      for (let edge = 0; edge < total; edge += 1) if (links[edge * 2] >= 0 && !seen[edge]) follow(edge);
      pen.strokeStyle = this.ink;
      pen.lineWidth = 1.5;
      pen.lineJoin = 'round';
      pen.stroke();
    }

    step() {
      const { sheet, across, down } = this;
      const { reach, push, speed } = this.options;
      this.time += (STEP / 1000) * speed;
      this.survey();
      this.settle();
      const box = this.box.getBoundingClientRect();
      const px = pointer.x - box.left;
      const py = pointer.y - box.top;
      const near = pointer.on && px > -reach && py > -reach && px < this.width + reach && py < this.height + reach;
      if (!near && !this.restless) return;

      let most = 0;
      for (let j = 0, at = 0; j < down; j += 1) {
        for (let i = 0; i < across; i += 1, at += 1) {
          const left = i ? at - 1 : at;
          const right = i < across - 1 ? at + 1 : at;
          const above = j ? at - across : at;
          const below = j < down - 1 ? at + across : at;
          let fx = -SPRING * sheet.x[at] + TENSION * (sheet.x[left] + sheet.x[right] + sheet.x[above] + sheet.x[below] - 4 * sheet.x[at]);
          let fy = -SPRING * sheet.y[at] + TENSION * (sheet.y[left] + sheet.y[right] + sheet.y[above] + sheet.y[below] - 4 * sheet.y[at]);
          if (near) {
            const dx = (i - 1) * SHEET - px;
            const dy = (j - 1) * SHEET - py;
            const far = Math.hypot(dx, dy);
            if (far < reach) {
              const strength = push * (1 - far / reach) ** 2;
              // Nothing at the very centre, so the sheet never tears there.
              const out = (PUSH * strength * Math.min(1, far / SHEET)) / (far || 1);
              fx += dx * out + TUG * strength * pointer.dx;
              fy += dy * out + TUG * strength * pointer.dy;
            }
          }
          sheet.vx[at] = (sheet.vx[at] + fx) * DAMPING;
          sheet.vy[at] = (sheet.vy[at] + fy) * DAMPING;
        }
      }
      for (let at = 0; at < sheet.x.length; at += 1) {
        sheet.x[at] += sheet.vx[at];
        sheet.y[at] += sheet.vy[at];
        most = Math.max(most, Math.abs(sheet.x[at]) + Math.abs(sheet.y[at]) + Math.abs(sheet.vx[at]) + Math.abs(sheet.vy[at]));
      }
      this.restless = near || most > 0.05;
    }
  }

  // Loaded with "defer", so the page is ready by now.
  const start = () => {
    const all = [...document.querySelectorAll('[data-lines]')].map((box) => {
      box.lines = new Lines(box);
      return box.lines;
    });
    if (!all.length) return;

    new MutationObserver(() => all.forEach((lines) => { lines.colour(); lines.draw(); }))
      .observe(document.documentElement, { attributeFilter: ['data-theme'] });

    const move = (event) => {
      if (pointer.on) {
        const limit = (distance) => Math.max(-QUICKEST, Math.min(QUICKEST, distance));
        pointer.dx = limit(pointer.dx + event.clientX - pointer.x);
        pointer.dy = limit(pointer.dy + event.clientY - pointer.y);
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.on = true;
    };
    const leave = () => { pointer.on = false; };
    addEventListener('pointerdown', move, { passive: true });
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') leave(); });
    addEventListener('pointercancel', leave);
    document.documentElement.addEventListener('pointerleave', leave);

    // The browser stops calling this while the tab is hidden.
    let then = 0;
    let owed = 0;
    const frame = (now) => {
      if (still.matches) { then = 0; return; }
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
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    still.addEventListener('change', () => requestAnimationFrame(frame));
  };
  start();
})();
