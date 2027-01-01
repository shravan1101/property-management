// Survey Lines: moving lines that answer the mouse.
//
// The idea: the lines on a surveyor's drawing, strung like an instrument. Each
// bundle follows one slow wave, gathering and opening as it goes. Every point on
// a line is held by a spring and by its neighbours, so the pointer parts the
// lines, a quick move plucks them, and the ripple runs along until it settles.
// The same seed always gives the same bundle.
//
// Use: <div class="lines" data-lines="top | side | login" aria-hidden="true"></div>
(() => {
  const KINDS = {
    top: { seed: 7, gap: 12, sway: 15, reach: 95 },
    side: { seed: 21, gap: 24, sway: 26, reach: 105, down: true },
    login: { seed: 42, gap: 19, sway: 26, reach: 140 },
  };
  const STEP = 1000 / 60;
  const SPACING = 14; // between the points of a line
  const SPRING = 0.022;
  const TENSION = 0.16;
  const DAMPING = 0.93;
  const PUSH = 2.8;
  const PLUCK = 0.1;
  const FURTHEST = 64;

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, dx: 0, dy: 0, on: false };

  function random(seed) {
    let a = seed;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // A smooth wandering value from -1 to 1, made of three slow waves.
  function wave(next, length) {
    const parts = [1, 0.55, 0.3].map((size, i) => ({
      size,
      pitch: ((i + 1) * (0.8 + next() * 0.5) * Math.PI * 2) / length,
      speed: (0.1 + next() * 0.12) * (next() < 0.5 ? -1 : 1),
      start: next() * Math.PI * 2,
    }));
    return (s, t) => parts.reduce((sum, p) => sum + p.size * Math.sin(s * p.pitch + t * p.speed + p.start), 0) / 1.85;
  }

  class Lines {
    constructor(box) {
      this.box = box;
      this.kind = KINDS[box.dataset.lines];
      this.form = box.parentElement.querySelector('form');
      this.canvas = box.appendChild(document.createElement('canvas'));
      this.pen = this.canvas.getContext('2d');
      const watch = new ResizeObserver(() => this.build());
      watch.observe(box);
      // The login lines stay above and below the form, however tall it gets.
      if (box.dataset.lines === 'login') watch.observe(this.form);
      this.build();
    }

    build() {
      const { width, height } = this.box.getBoundingClientRect();
      const scale = Math.min(devicePixelRatio || 1, 2);
      this.width = width;
      this.height = height;
      this.canvas.width = Math.round(width * scale);
      this.canvas.height = Math.round(height * scale);
      this.pen.setTransform(scale, 0, 0, scale, 0, 0);

      const { seed, gap, down } = this.kind;
      const length = down ? height : width;
      let bands = [[0, down ? width : height]];
      if (this.box.dataset.lines === 'login') {
        const top = this.box.getBoundingClientRect().top;
        const form = this.form.getBoundingClientRect();
        bands = [[0, form.top - top - 20], [form.bottom - top + 20, height]];
      }
      const next = random(seed);
      const count = Math.ceil(length / SPACING) + 1;
      this.bundles = bands.filter(([from, to]) => to - from > 70 && length > 60).map(([from, to]) => {
        const lines = Math.max(4, Math.min(12, Math.round((to - from) / gap)));
        const room = Math.min(1, (to - from) / 150);
        return {
          from,
          to,
          middle: (from + to) / 2,
          gap: (to - from) / (lines + 1),
          sway: this.kind.sway * (0.5 + room / 2),
          bend: wave(next, length * 1.1),
          spread: wave(next, length * 0.8),
          lines: Array.from({ length: lines }, (_, i) => ({
            place: i - (lines - 1) / 2,
            colour: i % 4 === 1 ? 1 : 0,
            off: new Float32Array(count),
            speed: new Float32Array(count),
          })),
        };
      });
      this.colour();
      this.draw(0);
    }

    colour() {
      const style = getComputedStyle(this.box);
      this.colours = ['--line-1', '--line-2'].map((name) => style.getPropertyValue(name).trim());
    }

    rest(bundle, line, s, t) {
      const open = 0.62 + 0.42 * bundle.spread(s, t);
      return bundle.middle + bundle.bend(s, t) * bundle.sway + line.place * bundle.gap * open;
    }

    step(t) {
      const { reach, down } = this.kind;
      const corner = this.box.getBoundingClientRect();
      const along = down ? pointer.y - corner.top : pointer.x - corner.left;
      const across = down ? pointer.x - corner.left : pointer.y - corner.top;
      const flick = down ? pointer.dx : pointer.dy;
      for (const bundle of this.bundles) {
        const near = pointer.on && across > bundle.from - reach && across < bundle.to + reach;
        for (const line of bundle.lines) {
          const { off, speed } = line;
          const last = off.length - 1;
          for (let i = 0; i <= last; i += 1) {
            const before = off[Math.max(i - 1, 0)];
            const after = off[Math.min(i + 1, last)];
            let force = -SPRING * off[i] + TENSION * (before + after - 2 * off[i]);
            const s = i * SPACING;
            if (near && Math.abs(s - along) < reach) {
              const away = this.rest(bundle, line, s, t) + off[i] - across;
              const far = Math.hypot(s - along, away);
              if (far < reach) {
                const strength = (1 - far / reach) ** 2;
                force += strength * (PUSH * (away < 0 ? -1 : 1) + PLUCK * flick);
              }
            }
            speed[i] = (speed[i] + force) * DAMPING;
          }
          for (let i = 0; i <= last; i += 1) off[i] = Math.max(-FURTHEST, Math.min(FURTHEST, off[i] + speed[i]));
        }
      }
    }

    draw(t) {
      const { pen, width, height } = this;
      const { down } = this.kind;
      pen.clearRect(0, 0, width, height);
      pen.lineWidth = 1.5;
      for (const bundle of this.bundles) {
        pen.save();
        // Each bundle stays in its own space, so lines never cross the form.
        pen.beginPath();
        if (down) pen.rect(bundle.from, 0, bundle.to - bundle.from, height);
        else pen.rect(0, bundle.from, width, bundle.to - bundle.from);
        pen.clip();
        for (const line of bundle.lines) {
          const points = Array.from(line.off, (off, i) => {
            const s = i * SPACING;
            const c = this.rest(bundle, line, s, t) + off;
            return down ? [c, s] : [s, c];
          });
          pen.strokeStyle = this.colours[line.colour];
          pen.beginPath();
          pen.moveTo(...points[0]);
          for (let i = 1; i < points.length - 1; i += 1) {
            const [x, y] = points[i];
            const [nx, ny] = points[i + 1];
            pen.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
          }
          pen.lineTo(...points.at(-1));
          pen.stroke();
        }
        pen.restore();
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const all = [...document.querySelectorAll('[data-lines]')].map((box) => new Lines(box));
    if (!all.length) return;

    new MutationObserver(() => all.forEach((lines) => { lines.colour(); if (still.matches) lines.draw(0); }))
      .observe(document.documentElement, { attributeFilter: ['data-theme'] });

    const move = (event) => {
      if (pointer.on) {
        pointer.dx += event.clientX - pointer.x;
        pointer.dy += event.clientY - pointer.y;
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
    let time = 0;
    let then = 0;
    let owed = 0;
    const frame = (now) => {
      if (still.matches) { then = 0; return; }
      owed = Math.min(owed + (then ? now - then : STEP), STEP * 4);
      then = now;
      if (owed >= STEP) {
        while (owed >= STEP) {
          owed -= STEP;
          time += STEP / 1000;
          all.forEach((lines) => lines.step(time));
          pointer.dx *= 0.5;
          pointer.dy *= 0.5;
        }
        all.forEach((lines) => lines.draw(time));
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    still.addEventListener('change', () => requestAnimationFrame(frame));
  });
})();
