import { Check, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback((text, { error = false } = {}) => {
    const id = (nextId.current += 1);
    setToasts((list) => [...list, { id, text, error }]);
    setTimeout(() => dismiss(id), 6000);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts" role="status">
        {toasts.map(({ id, text, error }) => {
          const Icon = error ? TriangleAlert : Check;
          return (
            <div key={id} className={`toast${error ? ' is-error' : ''}`}>
              <Icon className="icon" />
              <span>{text}</span>
              <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => dismiss(id)}>
                <X className="icon" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
