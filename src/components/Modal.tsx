import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';

interface ModalProps {
  open: boolean;
  id: string;
  titleId: string;
  onClose: () => void;
  children: ReactNode;
  /** Clase adicional para el contenedor `.modal-dialog` (ancho del editor). */
  dialogClassName?: string;
}

interface ModalEntry {
  dialog: () => HTMLElement | null;
}

/**
 * Pila de diálogos abiertos: controla la clase del body y qué backdrop puede
 * cerrar. El foco y Escape los gestiona `useFocusTrap` (también en pila).
 */
const modalStack: ModalEntry[] = [];

function syncBodyClass(): void {
  document.body.classList.toggle('bonsai-modal-open', modalStack.length > 0);
}

function topEntry(): ModalEntry | undefined {
  return modalStack[modalStack.length - 1];
}

export function Modal({ open, id, titleId, onClose, children, dialogClassName }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const entry: ModalEntry = { dialog: () => dialogRef.current };
    modalStack.push(entry);
    syncBodyClass();
    return () => {
      const index = modalStack.indexOf(entry);
      if (index >= 0) modalStack.splice(index, 1);
      syncBodyClass();
    };
  }, [open]);

  useFocusTrap(open, dialogRef, onClose);

  if (!open) return null;

  const isTop = () => {
    const top = topEntry();
    return !top || top.dialog() === dialogRef.current;
  };

  return createPortal(
    <>
      <div
        className="modal fade show is-open"
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialogRef}
        tabIndex={-1}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && isTop()) onClose();
        }}
      >
        <div
          className={`modal-dialog modal-dialog-centered${
            dialogClassName ? ` ${dialogClassName}` : ''
          }`}
        >
          <div className="modal-content">{children}</div>
        </div>
      </div>
      <div
        className="modal-backdrop fade show bonsai-modal-backdrop"
        onClick={() => {
          if (isTop()) onClose();
        }}
      />
    </>,
    document.body,
  );
}
