import { Eye, EyeOff, TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import Art from '../components/Art.jsx';
import Brand from '../components/Brand.jsx';
import Lines from '../components/Lines.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useAuth } from '../context/AuthContext.jsx';

const PROBLEMS = {
  401: ['Username or password is incorrect', 'Check both and try again.'],
  429: ['Too many attempts', 'Wait 15 minutes, then try again.'],
  offline: ['Can’t reach the main PC', 'Check that it’s on and that you’re on the same Wi-Fi.'],
};

export default function Login() {
  usePageTitle('Log in');
  const { login } = useAuth();
  const box = useRef(null);
  const [form, setForm] = useState({ name: '', password: '' });
  const [missing, setMissing] = useState({});
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    const empty = {
      name: form.name.trim() ? '' : 'Enter your username or email.',
      password: form.password ? '' : 'Enter your password.',
    };
    setMissing(empty);
    setProblem(null);
    if (empty.name || empty.password) return;
    setBusy(true);
    try {
      await login(form.name, form.password);
    } catch (error) {
      setProblem(PROBLEMS[error.status] ?? PROBLEMS.offline);
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <div className="login-form">
        <Lines kind="login" around={box} />
        <form ref={box} noValidate onSubmit={submit}>
          <Brand to="/login" />
          <h1>Log in to your property records</h1>
          {problem && (
            <div className="alert" role="alert">
              <TriangleAlert className="icon" />
              <div><strong>{problem[0]}</strong>{problem[1]}</div>
            </div>
          )}
          <div className="dialog-fields">
            <div className="field">
              <label htmlFor="login-name">Username or email</label>
              <input id="login-name" name="name" className="input" autoComplete="username" autoFocus placeholder="Enter your username or email" value={form.name} onChange={change} aria-invalid={missing.name ? 'true' : undefined} aria-describedby={missing.name ? 'login-name-error' : undefined} />
              {missing.name && <p className="error" id="login-name-error">{missing.name}</p>}
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <span className="with-icon password">
                <input id="login-password" name="password" className="input" type={reveal ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={change} aria-invalid={missing.password ? 'true' : undefined} aria-describedby={missing.password ? 'login-password-error' : undefined} />
                <button type="button" className="icon-btn" aria-label={reveal ? 'Hide password' : 'Show password'} onClick={() => setReveal(!reveal)}>
                  {reveal ? <EyeOff className="icon" /> : <Eye className="icon" />}
                </button>
              </span>
              {missing.password && <p className="error" id="login-password-error">{missing.password}</p>}
            </div>
          </div>
          <button type="submit" className={`btn save${busy ? ' is-loading' : ''}`} disabled={busy}>
            {busy ? 'Logging in' : 'Log in'}
          </button>
          <p className="muted">Need an account? Ask your administrator.</p>
        </form>
      </div>
      <div className="login-art">
        <svg className="curves" viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true">
          <path vectorEffect="non-scaling-stroke" d="M0 90C260 120 420 260 470 420M800 40C700 90 590 210 560 420" />
        </svg>
        <Art name="login" />
      </div>
    </main>
  );
}
