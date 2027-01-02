import { useId } from 'react';
import { priceOf, tidyPrice } from '../api/price.js';
import Select from './Select.jsx';

export function TextField({ label, error, icon: Icon, ...input }) {
  const id = useId();
  const control = (
    <input id={id} className="input" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined} {...input} />
  );
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {Icon ? <span className="with-icon lead"><Icon className="icon" />{control}</span> : control}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export const PRICE_HELP = 'Enter a price like 45,00,000, 45 L or 1.2 cr.';

// A price box. Leaving it writes the amount out in full and reports what was typed.
// There is no number pad on phones, because "L" and "cr" need letters.
export function PriceField({ label, error, value, onChange, onDone, ...input }) {
  const id = useId();
  const done = () => {
    const tidied = tidyPrice(value);
    if (tidied !== value) onChange(tidied);
    onDone?.(tidied, !value.trim() || priceOf(value) !== null);
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="with-icon unit">
        <span className="sign" aria-hidden="true">₹</span>
        <input id={id} className="input num" type="text" autoComplete="off" value={value} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => onChange(event.target.value)} onBlur={done}
          onKeyDown={(event) => { if (event.key === 'Enter' && onDone) { event.preventDefault(); done(); } }} {...input} />
      </span>
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export function TextAreaField({ label, error, ...area }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className="input" aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined} {...area} />
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export { Select };

export function SelectField({ label, error, ...select }) {
  const id = useId();
  return (
    <div className="field">
      {/* A click on the label moves to the box without opening it, as with a <select>. */}
      <label htmlFor={id} onClick={(event) => { event.preventDefault(); document.getElementById(id).focus(); }}>{label}</label>
      <Select id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined} {...select} />
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}
