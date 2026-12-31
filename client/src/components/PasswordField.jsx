import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';

export default function PasswordField({ label, error, hint, ...input }) {
  const id = useId();
  const [reveal, setReveal] = useState(false);
  const note = error || hint;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <span className="with-icon password">
        <input id={id} className="input" type={reveal ? 'text' : 'password'} aria-invalid={error ? 'true' : undefined} aria-describedby={note ? `${id}-note` : undefined} {...input} />
        <button type="button" className="icon-btn" aria-label={`${reveal ? 'Hide' : 'Show'} ${label.toLowerCase().replace(' (required)', '')}`} onClick={() => setReveal(!reveal)}>
          {reveal ? <EyeOff className="icon" /> : <Eye className="icon" />}
        </button>
      </span>
      {note && <p className={error ? 'error' : 'hint'} id={`${id}-note`}>{note}</p>}
    </div>
  );
}
