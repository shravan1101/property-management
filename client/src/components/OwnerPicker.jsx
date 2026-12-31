import { Search } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { api } from '../api/index.js';

// Type a name or phone number, then choose from the matches.
export default function OwnerPicker({ owner, onChange, error }) {
  const id = useId();
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState(false);
  const [matches, setMatches] = useState([]);
  const [active, setActive] = useState(0);
  const text = owner ? owner.ownerName : typed;
  const q = owner ? '' : typed.trim();

  useEffect(() => {
    if (!open) return undefined;
    let current = true;
    api.owners({ q, limit: 8 }).then(
      (result) => { if (current) { setMatches(result.items); setActive(0); } },
      () => current && setMatches([]),
    );
    return () => { current = false; };
  }, [open, q]);

  const choose = (item) => {
    onChange(item);
    setTyped('');
    setOpen(false);
  };

  const keys = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) setOpen(true);
      else if (matches.length) setActive((active + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
    } else if (event.key === 'Enter' && open) {
      event.preventDefault(); // don't save the whole form
      if (matches[active]) choose(matches[active]);
    } else if (event.key === 'Escape') setOpen(false);
  };

  return (
    <div className="field picker">
      <label htmlFor={id}>Property owner (required)</label>
      <span className="with-icon lead">
        <Search className="icon" />
        <input
          id={id}
          className="input"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && matches[active] ? `${id}-${matches[active].id}` : undefined}
          aria-invalid={error ? 'true' : undefined}
          placeholder="Search owners by name or phone"
          value={text}
          onFocus={(event) => event.target.select()}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={keys}
          onChange={(event) => { setTyped(event.target.value); setOpen(true); if (owner) onChange(null); }}
        />
      </span>
      {open && (
        <ul className="options" id={`${id}-list`} role="listbox">
          {matches.map((item, i) => (
            <li key={item.id} id={`${id}-${item.id}`} role="option" aria-selected={i === active} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(item)}>
              {item.ownerName}<span className="small muted">{item.phone}</span>
            </li>
          ))}
          {!matches.length && <li className="muted" role="presentation">No owners match.</li>}
        </ul>
      )}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
