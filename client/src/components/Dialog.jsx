import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { isOutside } from './isOutside.js';

// A native <dialog>: the browser traps focus, handles Escape and returns focus.
export default function Dialog({ open, onClose, title, className = 'dialog', children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector('[data-autofocus]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={className} aria-labelledby={titleId} onClose={() => open && onClose()} onClick={(event) => isOutside(event) && onClose()}>
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <X className="icon" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
