import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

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

export function Select({ children, ...select }) {
  return (
    <span className="with-icon trail">
      <ChevronDown className="icon" />
      <select className="input" {...select}>{children}</select>
    </span>
  );
}

export function SelectField({ label, error, ...select }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Select id={id} aria-invalid={error ? 'true' : undefined} {...select} />
      {error && <p className="error">{error}</p>}
    </div>
  );
}
