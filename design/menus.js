// Themed drop-down menus. Each <select class="input"> keeps its value but is
// hidden behind a button and a list that follow the theme.
(() => {
  let count = 0;

  const enhance = (select) => {
    const id = `menu-${++count}`;
    const label = select.labels?.[0];
    const button = document.createElement('button');
    const list = document.createElement('ul');

    button.type = 'button';
    button.className = 'input menu-button';
    button.setAttribute('role', 'combobox');
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', id);
    for (const name of ['aria-label', 'aria-describedby', 'aria-invalid']) {
      if (select.hasAttribute(name)) button.setAttribute(name, select.getAttribute(name));
    }
    if (label && !select.hasAttribute('aria-label')) {
      label.id ||= `${id}-label`;
      button.setAttribute('aria-labelledby', label.id);
    }
    button.disabled = select.disabled;

    list.className = 'menu';
    list.id = id;
    list.popover = 'manual'; // drawn above everything, dialogs included
    list.setAttribute('role', 'listbox');

    // Hidden options, such as "Choose a type", show in the button but not in the list.
    const choices = () => [...select.options].filter((option) => !option.hidden);
    let active = 0;
    let typed = '';
    let timer;

    const render = () => {
      const option = select.options[select.selectedIndex];
      button.textContent = option?.text ?? '';
      button.classList.toggle('is-empty', !select.value);
    };
    const isOpen = () => list.matches(':popover-open');

    const highlight = (n) => {
      const items = [...list.children];
      active = Math.max(0, Math.min(n, items.length - 1));
      items.forEach((item, i) => item.classList.toggle('is-active', i === active));
      button.setAttribute('aria-activedescendant', items[active].id);
      items[active].scrollIntoView({ block: 'nearest' });
    };

    // Below the box, or above it when there is more room there.
    const place = () => {
      const box = button.getBoundingClientRect();
      const below = innerHeight - box.bottom - 12;
      const above = box.top - 12;
      list.style.maxHeight = '';
      const wanted = Math.min(list.scrollHeight + 2, 372);
      const up = below < wanted && above > below;
      const height = Math.min(wanted, up ? above : below);
      list.style.maxHeight = `${height}px`;
      const width = Math.max(box.width, 200); // wide enough for "Under Maintenance"
      list.style.width = `${width}px`;
      list.style.left = `${Math.min(box.left, innerWidth - width - 8)}px`;
      list.style.top = `${up ? box.top - height - 4 : box.bottom + 4}px`;
    };

    const close = () => {
      if (!isOpen()) return;
      list.hidePopover();
      button.setAttribute('aria-expanded', 'false');
      button.removeAttribute('aria-activedescendant');
      removeEventListener('scroll', place, true);
      removeEventListener('resize', place);
      document.removeEventListener('pointerdown', outside, true);
    };
    const outside = (event) => {
      if (!button.contains(event.target) && !list.contains(event.target)) close();
    };

    const choose = (option) => {
      const changed = !option.selected;
      select.value = option.value;
      close();
      if (!changed) return;
      button.removeAttribute('aria-invalid');
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const open = () => {
      list.replaceChildren(...choices().map((option, i) => {
        const item = document.createElement('li');
        item.id = `${id}-${i}`;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', option.selected);
        item.textContent = option.text;
        item.addEventListener('pointermove', () => highlight(i));
        item.addEventListener('click', (event) => { event.stopPropagation(); choose(option); });
        return item;
      }));
      list.showPopover();
      button.setAttribute('aria-expanded', 'true');
      place();
      highlight(choices().findIndex((option) => option.selected));
      addEventListener('scroll', place, true);
      addEventListener('resize', place);
      document.addEventListener('pointerdown', outside, true);
    };

    // Typing letters jumps to the choice that starts with them.
    const search = (letter) => {
      clearTimeout(timer);
      typed += letter.toLowerCase();
      timer = setTimeout(() => { typed = ''; }, 600);
      const found = choices().findIndex((option) => option.text.toLowerCase().startsWith(typed));
      if (found >= 0) highlight(found);
    };

    button.addEventListener('click', () => {
      button.focus(); // Safari doesn't focus a tapped button by itself
      if (isOpen()) close(); else open();
    });
    button.addEventListener('blur', close);
    button.addEventListener('keydown', (event) => {
      const { key } = event;
      const letter = key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
      if (!isOpen()) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) { event.preventDefault(); open(); }
        else if (letter) { open(); search(key); }
        return;
      }
      if (key === 'Tab') { close(); return; }
      if (letter) { search(key); return; }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(key)) return;
      event.preventDefault();
      event.stopPropagation(); // Escape closes the menu, not the dialog around it
      if (key === 'ArrowDown') highlight(active + 1);
      else if (key === 'ArrowUp') highlight(active - 1);
      else if (key === 'Home') highlight(0);
      else if (key === 'End') highlight(list.children.length - 1);
      else if (key === 'Escape') close();
      else choose(choices()[active]);
    });

    list.addEventListener('pointerdown', (event) => event.preventDefault()); // keep focus on the button
    list.addEventListener('click', (event) => event.stopPropagation());
    label?.addEventListener('click', (event) => { event.preventDefault(); button.focus(); });

    // Keep the button's words right when a script sets the value.
    const value = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    Object.defineProperty(select, 'value', {
      get: () => value.get.call(select),
      set: (next) => { value.set.call(select, next); render(); },
    });
    select.addEventListener('change', render);

    select.hidden = true;
    select.after(button, list);
    render();
    return { select, button, open };
  };

  document.addEventListener('DOMContentLoaded', () => {
    const menus = [...document.querySelectorAll('select.input')].map(enhance);

    // ?menu=type shows that menu open.
    const wanted = new URLSearchParams(location.search).get('menu');
    const menu = wanted && menus.find(({ select, button }) => select.id === wanted && button.offsetParent);
    if (menu) setTimeout(() => { menu.button.focus(); menu.open(); }, 100);
  });
})();
