import { useId } from 'react';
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
