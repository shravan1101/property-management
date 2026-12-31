import { useState } from 'react';
import { api } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import Dialog from './Dialog.jsx';
import { TextAreaField, TextField } from './Field.jsx';

function OwnerForm({ owner, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => ({ ownerName: '', phone: '', email: '', address: '', notes: '', ...owner }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const bind = (name) => ({ name, value: form[name], error: errors[name], onChange: (e) => {
    setForm({ ...form, [name]: e.target.value });
    setErrors({ ...errors, [name]: undefined });
  } });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const saved = owner ? await api.updateOwner(owner.id, form) : await api.createOwner(form);
      toast('Owner saved');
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
        <TextField label="Name (required)" placeholder="Person or company" data-autofocus {...bind('ownerName')} />
        <TextField label="Phone (required)" type="tel" placeholder="01632 960000" {...bind('phone')} />
        <TextField label="Email" type="email" placeholder="name@example.com" {...bind('email')} />
        <TextAreaField label="Address" placeholder="Building, street, city and postcode" {...bind('address')} />
        <TextAreaField label="Notes" placeholder="Best time to call, who holds the keys" {...bind('notes')} />
      </div>
      <div className="dialog-foot">
        <button type="button" className="btn secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className={`btn${busy ? ' is-loading' : ''}`} disabled={busy}>Save owner</button>
      </div>
    </form>
  );
}

// Adds an owner, or edits one when `owner` is given.
export default function OwnerFormDialog({ open, owner, onClose, onSaved }) {
  return (
    <Dialog open={open} onClose={onClose} title={owner ? 'Edit owner' : 'Add owner'} className="dialog form-dialog">
      {open && <OwnerForm owner={owner} onClose={onClose} onSaved={onSaved} />}
    </Dialog>
  );
}
