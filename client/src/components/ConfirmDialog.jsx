import { useState } from 'react';
import Dialog from './Dialog.jsx';

export default function ConfirmDialog({ open, onClose, title, action, onConfirm, children }) {
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={busy ? () => {} : onClose} title={title}>
      <p>{children}</p>
      <div className="dialog-foot">
        <button type="button" className="btn secondary" data-autofocus disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className={`btn danger${busy ? ' is-loading' : ''}`} disabled={busy} onClick={confirm}>{action}</button>
      </div>
    </Dialog>
  );
}
