// Preview behaviour only: theme, role, page states, dialogs and messages.
// The real app replaces this file with React.
(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const store = {
    get: (key) => { try { return localStorage.getItem(key); } catch { return null; } },
    set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
  };
  const system = matchMedia('(prefers-color-scheme: dark)');

  // Theme: light, dark, warm or device
  const applyTheme = (choice) => {
    root.dataset.theme = choice === 'device' ? (system.matches ? 'dark' : 'light') : choice;
  };
  let theme = params.get('theme') || store.get('theme') || 'light';
  applyTheme(theme);
  system.addEventListener('change', () => applyTheme(theme));

  // Role: admin or user
  const role = params.get('role') || store.get('role') || 'admin';
  root.dataset.role = role;
  store.set('role', role);

  document.addEventListener('DOMContentLoaded', () => {
    const $$ = (selector) => [...document.querySelectorAll(selector)];

    // Page state, such as ?state=loading
    const state = params.get('state') || 'default';
    $$('[data-in]').forEach((el) => { el.hidden = !el.dataset.in.split(' ').includes(state); });

    // Theme and role controls
    const syncTheme = () => $$('[name="theme"]').forEach((input) => {
      if (input.type === 'radio') input.checked = input.value === theme; else input.value = theme;
    });
    const setTheme = (choice) => { theme = choice; store.set('theme', choice); applyTheme(choice); syncTheme(); };
    syncTheme();
    $$('[name="theme"]').forEach((input) => input.addEventListener('change', () => setTheme(input.value)));
    $$('[data-theme-toggle]').forEach((button) => button.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark')));
    $$('[name="preview-role"]').forEach((input) => {
      input.value = role;
      input.addEventListener('change', () => { root.dataset.role = input.value; store.set('role', input.value); });
    });

    // Messages
    const toast = (text) => {
      const template = document.getElementById('toast');
      if (!template) return;
      const item = template.content.firstElementChild.cloneNode(true);
      item.querySelector('span').textContent = text;
      item.querySelector('button').addEventListener('click', () => item.remove());
      document.querySelector('.toasts').append(item);
      setTimeout(() => item.remove(), 6000);
    };
    if (params.get('toast')) toast(params.get('toast'));

    const finish = (el) => {
      if (el.dataset.go) location.href = el.dataset.go; else if (el.dataset.toast) toast(el.dataset.toast);
    };

    // Dialogs
    const open = (id, name) => {
      const dialog = document.getElementById(id);
      if (!dialog) return;
      if (name) {
        dialog.querySelectorAll('[data-name]').forEach((el) => { el.textContent = name; });
        dialog.querySelectorAll('[data-fill-name]').forEach((el) => { el.value = name; });
      }
      dialog.showModal();
    };
    document.addEventListener('click', (event) => {
      const opener = event.target.closest('[data-open]');
      if (opener) { event.preventDefault(); open(opener.dataset.open, opener.dataset.for); return; }
      const closer = event.target.closest('[data-close]');
      if (closer) { closer.closest('dialog').close(); finish(closer); return; }
      const action = event.target.closest('button[data-go], button[data-toast]');
      if (action) finish(action);
      if (event.target.matches('dialog')) event.target.close();
    });
    document.addEventListener('submit', (event) => event.preventDefault());
    if (params.get('open')) open(params.get('open'), params.get('for'));

    // Show or hide a password
    $$('[data-reveal]').forEach((button) => button.addEventListener('click', () => {
      const input = button.parentElement.querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }));

    // Land has no bedrooms, bathrooms or floors
    const type = document.getElementById('type');
    if (type) {
      const sync = () => $$('[data-not-land]').forEach((el) => { el.hidden = type.value === 'Land'; });
      if (state === 'land') type.value = 'Land';
      type.addEventListener('change', sync);
      sync();
    }

    // Choosing Custom under Type or Status opens a box to type your own
    $$('.choice').forEach((choice) => {
      const select = choice.querySelector('select');
      const box = choice.querySelector('[data-custom]');
      const sync = () => { box.hidden = select.value !== 'Custom'; };
      const demo = params.get(select.id.startsWith('type') ? 'type' : 'status');
      if (demo?.startsWith('custom') && state === 'default') {
        select.value = 'Custom';
        if (demo === 'custom-error') {
          box.querySelector('.error').hidden = false;
          box.querySelector('input').setAttribute('aria-invalid', 'true');
        }
      }
      select.addEventListener('change', () => { sync(); if (!box.hidden) box.querySelector('input').focus(); });
      sync();
    });

    // Prices can be typed as 45,00,000, 45 L, 1.2 cr or 1 cr 20 L. Leaving the
    // box writes them out in full. Gives null for anything that isn't a price.
    const UNITS = { __proto__: null, k: 1e3, thousand: 1e3, l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crs: 1e7, crore: 1e7, crores: 1e7 };
    const priceOf = (text) => {
      const typed = text.toLowerCase().replace(/[₹,\s]/g, '');
      if (/^(\d+\.?\d*|\.\d+)$/.test(typed)) return Number(typed);
      const parts = [...typed.matchAll(/(\d+\.?\d*|\.\d+)([a-z]+)\.?/g)];
      if (!parts.length || parts.map((part) => part[0]).join('') !== typed) return null;
      // Each unit must be known and smaller than the one before it.
      const units = parts.map((part) => UNITS[part[2]]);
      if (units.some((unit, i) => !unit || unit >= units[i - 1])) return null;
      return Math.round(parts.reduce((sum, part, i) => sum + Number(part[1]) * units[i], 0) * 100) / 100;
    };
    const prices = $$('[data-price]');
    const check = (input) => {
      const price = input.value.trim() ? priceOf(input.value) : 0;
      const wrong = price === null;
      if (price) input.value = price.toLocaleString('en-IN', { maximumFractionDigits: 2 });
      input.closest('.field').querySelector('.error').hidden = !wrong;
      if (wrong) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    };
    prices.forEach((input) => input.addEventListener('change', () => check(input)));
    if (params.get('price') === 'error' && prices[0]) { prices[0].value = 'forty lakh'; check(prices[0]); }
    if (params.get('price') === 'range') {
      prices.forEach((input) => { input.value = input.id.includes('min') ? '50 L' : '1.5 cr'; check(input); });
      $$('[data-price-chip]').forEach((chip) => { chip.hidden = false; });
      $$('[data-no-price]').forEach((card) => { card.hidden = true; });
      $$('.card').forEach((card) => {
        const n = Number(card.querySelector('.price')?.textContent.replace(/[₹,]/g, ''));
        if (n < 5e6 || n > 1.5e7) card.hidden = true;
      });
      $$('.results strong[data-in~="default"]').forEach((el) => { el.textContent = '3 properties'; });
      $$('.pages .num').forEach((el) => { el.textContent = 'Showing 1 to 3 of 3'; });
      $$('.pages ul').forEach((el) => { el.hidden = true; });
    }

    // Media viewer
    const viewer = document.getElementById('viewer');
    if (viewer) {
      const photos = viewer.dataset.photos.split(' ');
      let at = 0;
      const show = (n) => {
        at = (n + photos.length) % photos.length;
        viewer.querySelector('img').src = 'assets/' + photos[at] + '.svg';
        viewer.querySelector('img').alt = 'Photo ' + (at + 1);
        viewer.querySelector('[data-position]').textContent = (at + 1) + ' of ' + photos.length;
      };
      $$('[data-photo]').forEach((button) => button.addEventListener('click', () => { show(Number(button.dataset.photo)); viewer.showModal(); }));
      viewer.querySelectorAll('[data-step]').forEach((button) => button.addEventListener('click', () => show(at + Number(button.dataset.step))));
      viewer.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') show(at - 1);
        if (event.key === 'ArrowRight') show(at + 1);
      });
      let startX = 0;
      viewer.addEventListener('touchstart', (event) => { startX = event.touches[0].clientX; }, { passive: true });
      viewer.addEventListener('touchend', (event) => {
        const moved = event.changedTouches[0].clientX - startX;
        if (Math.abs(moved) > 50) show(at + (moved < 0 ? 1 : -1));
      });
      show(0);
    }
  });
})();
