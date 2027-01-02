import { ChevronDown } from 'lucide-react';
import { Children, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

const KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'];

// A themed drop-down. It takes <option> children and calls onChange like a <select>.
// A hidden option, such as "Choose a type", shows in the box but not in the list.
export default function Select({ id, value, onChange, children, ...rest }) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: '', at: 0 });

  const options = Children.toArray(children).map(({ props }) => {
    const text = Children.toArray(props.children).join('');
    return { value: props.value ?? text, text, hidden: props.hidden };
  });
  const chosen = options.find((o) => o.value === value);
  const choices = options.filter((o) => !o.hidden);
  const current = Math.min(active, choices.length - 1);

  // Below the box, or above it when there is more room there.
  const place = useCallback(() => {
    const menu = list.current;
    const box = button.current.getBoundingClientRect();
    const below = window.innerHeight - box.bottom - 12;
    const above = box.top - 12;
    menu.style.maxHeight = '';
    const wanted = Math.min(menu.scrollHeight + 2, 320);
    const up = below < wanted && above > below;
    const height = Math.min(wanted, up ? above : below);
    const width = Math.max(box.width, 200); // wide enough for "Under Maintenance"
    Object.assign(menu.style, {
      maxHeight: `${height}px`,
      width: `${width}px`,
      left: `${Math.min(box.left, window.innerWidth - width - 8)}px`,
      top: `${up ? box.top - height - 4 : box.bottom + 4}px`,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const menu = list.current;
    menu.showPopover(); // drawn above everything, pop-ups included
    place();
    const outside = (event) => {
      if (!button.current.contains(event.target) && !menu.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      menu.hidePopover();
    };
  }, [open, place]);

  useEffect(() => {
    if (open) list.current.children[current]?.scrollIntoView({ block: 'nearest' });
  }, [open, current]);

  const show = () => {
    setActive(Math.max(choices.findIndex((o) => o.value === value), 0));
    setOpen(true);
  };
  const choose = (option) => {
    setOpen(false);
    if (option && option.value !== value) onChange({ target: { value: option.value } });
  };

  // Typing letters jumps to the choice that starts with them.
  const search = (letter) => {
    const now = Date.now();
    const text = (now - typed.current.at < 600 ? typed.current.text : '') + letter.toLowerCase();
    typed.current = { text, at: now };
    const found = choices.findIndex((o) => o.text.toLowerCase().startsWith(text));
    if (found >= 0) setActive(found);
  };

  const keys = (event) => {
    const { key } = event;
    const letter = key.length === 1 && key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        event.preventDefault();
        show();
      } else if (letter) {
        show();
        search(key);
      }
      return;
    }
    if (key === 'Tab') setOpen(false);
    else if (letter) search(key);
    if (!KEYS.includes(key)) return;
    event.preventDefault(); // also stops Escape closing a pop-up around the menu
    event.stopPropagation();
    if (key === 'ArrowDown') setActive(Math.min(current + 1, choices.length - 1));
    else if (key === 'ArrowUp') setActive(Math.max(current - 1, 0));
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(choices.length - 1);
    else if (key === 'Escape') setOpen(false);
    else choose(choices[current]);
  };

  return (
    <>
      <span className="with-icon trail">
        <ChevronDown className="icon" />
        <button
          {...rest}
          ref={button}
          id={id}
          type="button"
          className={`input menu-button${value === '' ? ' is-empty' : ''}`}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open ? `${listId}-${current}` : undefined}
          onClick={(event) => {
            event.currentTarget.focus(); // Safari doesn't focus a tapped button by itself
            if (open) setOpen(false);
            else show();
          }}
          onBlur={() => setOpen(false)}
          onKeyDown={keys}
        >
          {chosen?.text ?? value}
        </button>
      </span>
      <ul
        ref={list}
        id={listId}
        className="menu"
        role="listbox"
        popover="manual"
        onPointerDown={(event) => event.preventDefault()} // keep focus on the button
        onClick={(event) => event.stopPropagation()}
      >
        {choices.map((option, i) => (
          <li
            key={option.value}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={option.value === value}
            className={i === current ? 'is-active' : undefined}
            onPointerMove={() => setActive(i)}
            onClick={() => choose(option)}
          >
            {option.text}
          </li>
        ))}
      </ul>
    </>
  );
}
