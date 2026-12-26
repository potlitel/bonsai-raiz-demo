import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  open: boolean;
  id: string;
  titleId: string;
  onClose: () => void;
  children: ReactNode;
  /** Clase adicional para el contenedor `.modal-dialog` (ancho del editor). */
  dialogClassName?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalEntry {
  dialog: () => HTMLElement | null;
  onClose: () => void;
}

/**
 * Pila de diálogos abiertos. Solo el diálogo superior captura Tab/Escape y
 * mantiene el foco; los editores pueden abrir un selector encima sin que
 * ambos modales reaccionen a la vez.
 */
const modalStack: ModalEntry[] = [];

function syncBodyClass(): void {
  document.body.classList.toggle('bonsai-modal-open', modalStack.length > 0);
}

function topEntry(): ModalEntry | undefined {
  return modalStack[modalStack.length - 1];
}

function focusablesIn(dialog: HTMLElement | null): HTMLElement[] {
  if (!dialog) return [];
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((element) => {
    if (element.hasAttribute('disabled')) return false;
    if (element.getAttribute('aria-hidden') === 'true') return false;
    return element.getClientRects().length > 0;
  });
}

function handleGlobalKeyDown(event: KeyboardEvent): void {
  if (modalStack.length === 0) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    topEntry()?.onClose();
    return;
  }
  if (event.key !== 'Tab') return;

  const top = topEntry();
  const dialog = top?.dialog() ?? null;
  if (!top || !dialog) return;

  const items = focusablesIn(dialog);
  if (items.length === 0) {
    event.preventDefault();
    dialog.focus();
    return;
  }

  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement as HTMLElement | null;

  if (!active || !dialog.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }

  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function attachGlobalKeyDown(): void {
  document.addEventListener('keydown', handleGlobalKeyDown, true);
}

function detachGlobalKeyDownIfEmpty(): void {
  if (modalStack.length === 0) {
    document.removeEventListener('keydown', handleGlobalKeyDown, true);
  }
}

export function Modal({ open, id, titleId, onClose, children, dialogClassName }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;

    triggerRef.current = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    const entry: ModalEntry = {
      dialog: () => dialogRef.current,
      onClose: () => closeRef.current(),
    };
    const wasEmpty = modalStack.length === 0;
    modalStack.push(entry);
    syncBodyClass();
    if (wasEmpty) attachGlobalKeyDown();

    const preferred = dialog?.querySelector<HTMLElement>('[data-autofocus]');
    const first = focusablesIn(dialog)[0];
    (preferred ?? first ?? dialog)?.focus();

    return () => {
      const index = modalStack.indexOf(entry);
      if (index >= 0) modalStack.splice(index, 1);
      syncBodyClass();
      detachGlobalKeyDownIfEmpty();
      const trigger = triggerRef.current;
      if (trigger && trigger.isConnected) trigger.focus();
    };
  }, [open]);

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
          if (event.target === event.currentTarget && isTop()) closeRef.current();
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
          if (isTop()) closeRef.current();
        }}
      />
    </>,
    document.body,
  );
}
