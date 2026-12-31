import { useState } from 'react';
import { api } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Dialog from './Dialog.jsx';
import { SelectField, TextField } from './Field.jsx';
import PasswordField from './PasswordField.jsx';

function UserForm({ user, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ username: user?.username ?? '', email: user?.email ?? '', role: user?.role ?? 'user', password: '' });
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
    setBusy(true);
    try {
      const saved = user ? await api.updateUser(user.id, form) : await api.createUser(form);
      toast('User saved');
      onSaved(saved);
    } catch (error) {
      if (error.fields) setErrors(error.fields);
      else toast(error.status ? error.message : 'Couldn’t save. Check the connection and try again.', { error: true });
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={submit}>
      <div className="dialog-fields">
        <TextField label="Username (required)" placeholder="Used to log in" autoComplete="off" data-autofocus {...bind('username')} />
        <TextField label="Email (required)" type="email" placeholder="name@example.com" autoComplete="off" {...bind('email')} />
        <SelectField label="Role (required)" {...bind('role')}>
          <option value="user">Regular user</option>
          <option value="admin">Admin</option>
        </SelectField>
        <p className="hint role-hint">Regular users can view records but can&apos;t change them.</p>
        <PasswordField label={user ? 'New password' : 'Password (required)'} placeholder={user ? 'Leave empty to keep the current one' : 'Enter a password'} hint="Use at least 10 characters" autoComplete="new-password" {...bind('password')} />
      </div>
      <div className="dialog-foot">
        <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className={`btn${busy ? ' is-loading' : ''}`} disabled={busy}>Save user</button>
      </div>
    </form>
  );
}

export default function UserFormDialog({ open, user, onClose, onSaved }) {
  return (
    <Dialog open={open} onClose={onClose} title={user ? `Edit ${user.username}` : 'Add user'} className="dialog form-dialog">
      {open && <UserForm user={user} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}
