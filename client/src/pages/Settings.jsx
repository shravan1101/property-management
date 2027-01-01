import { useState } from 'react';
import { api } from '../api/index.js';
import PasswordField from '../components/PasswordField.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EMPTY = { currentPassword: '', newPassword: '', confirm: '' };

function ChangePassword() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const bind = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (e) => {
      setForm({ ...form, [name]: e.target.value });
      setErrors({ ...errors, [name]: undefined });
    },
  });

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password.';
    if (form.newPassword.length < 10) found.newPassword = 'Use at least 10 characters.';
    if (form.confirm !== form.newPassword) found.confirm = 'The new passwords don’t match.';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await api.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm(EMPTY);
      toast('Password changed');
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      else toast(error.status ? error.message : 'Couldn’t save. Check the connection and try again.', { error: true });
    }
    setBusy(false);
  };

  return (
    <form className="narrow" noValidate onSubmit={submit}>
      <PasswordField label="Current password" autoComplete="current-password" placeholder="Enter your current password" {...bind('currentPassword')} />
      <PasswordField label="New password" autoComplete="new-password" placeholder="Enter a new password" hint="Use at least 10 characters" {...bind('newPassword')} />
      <PasswordField label="Confirm new password" autoComplete="new-password" placeholder="Enter the new password again" {...bind('confirm')} />
      <button type="submit" className={`btn start${busy ? ' is-loading' : ''}`} disabled={busy}>Change password</button>
    </form>
  );
}

export default function Settings() {
  usePageTitle('Settings');
  const { user, isAdmin } = useAuth();
  const { choice, setTheme } = useTheme();
  return (
    <>
      <div className="page-head"><h1>Settings</h1></div>
      <div>
        <section className="form-section">
          <div>
            <h2>Your account</h2>
            <p>{isAdmin ? 'Change these details in Manage Users.' : 'Ask an admin to change these details.'}</p>
          </div>
          <dl className="facts narrow">
            <div><dt>Username</dt><dd>{user.username}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Role</dt><dd>{isAdmin ? 'Admin' : 'Regular user'}</dd></div>
          </dl>
        </section>
        <section className="form-section">
          <div>
            <h2>Appearance</h2>
            <p>This applies to this device only.</p>
          </div>
          <div className="narrow"><div role="radiogroup" aria-label="Appearance">
            {[['light', 'Light'], ['dark', 'Dark'], ['warm', 'Warm'], ['device', 'Match device']].map(([value, label]) => (
              <label className="radio" key={value}>
                <input type="radio" name="theme" checked={choice === value} onChange={() => setTheme(value)} />
                {label}
              </label>
            ))}
          </div></div>
        </section>
        <section className="form-section">
          <div>
            <h2>Change password</h2>
            <p>You&apos;ll stay signed in on this device.</p>
          </div>
          <ChangePassword />
        </section>
      </div>
    </>
  );
}
