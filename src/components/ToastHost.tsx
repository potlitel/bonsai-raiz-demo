import { createPortal } from 'react-dom';
import type { ToastItem } from '../state/ToastContext';

interface ToastHostProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

function toastIcon(type: ToastItem['type']): string {
  if (type === 'success') return 'icon-tick';
  if (type === 'error') return 'icon-close2';
  return 'icon-messages';
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="bonsai-toast-host" aria-live="polite" aria-atomic="false">
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`bonsai-toast bonsai-toast--${item.type}`}
          role={item.type === 'error' ? 'alert' : 'status'}
        >
          <span
            className={`icon ${toastIcon(item.type)} bonsai-toast-icon`}
            aria-hidden="true"
          />
          <p className="bonsai-toast-message">{item.message}</p>
          <button
            type="button"
            className="bonsai-toast-close"
            aria-label="Cerrar notificación"
            onClick={() => onDismiss(item.id)}
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
