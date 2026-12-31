import { Eye, EyeOff, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import art from '../assets/house.svg';
import Brand from '../components/Brand.jsx';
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
        <form noValidate onSubmit={submit}>
          <h1 className="sr-only">Log in</h1>
          <Brand to="/login" />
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
      <div className="login-art"><img className="photo" src={art} alt="" /></div>
    </main>
  );
}
