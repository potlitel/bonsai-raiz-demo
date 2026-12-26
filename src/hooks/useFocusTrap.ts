import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface TrapEntry {
  container: () => HTMLElement | null;
  onClose?: () => void;
}

const trapStack: TrapEntry[] = [];
let keyDownAttached = false;

function focusablesIn(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => {
      if (element.hasAttribute('disabled')) return false;
      if (element.getAttribute('aria-hidden') === 'true') return false;
      if (element.closest('[hidden], [aria-hidden="true"]')) return false;
      return element.getClientRects().length > 0;
    },
  );
}

function handleKeyDown(event: KeyboardEvent): void {
  const top = trapStack[trapStack.length - 1];
  if (!top) return;

  if (event.key === 'Escape') {
    if (!top.onClose) return;
    event.preventDefault();
    event.stopPropagation();
    top.onClose();
    return;
  }
  if (event.key !== 'Tab') return;

  const container = top.container();
  if (!container) return;

  const items = focusablesIn(container);
  if (items.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement as HTMLElement | null;

  if (!active || !container.contains(active)) {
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

function setKeyDownListener(attached: boolean): void {
  if (attached === keyDownAttached) return;
  keyDownAttached = attached;
  if (attached) document.addEventListener('keydown', handleKeyDown, true);
  else document.removeEventListener('keydown', handleKeyDown, true);
}

/**
 * Atrapa el foco dentro de `containerRef` mientras `active` sea true:
 * guarda el elemento previo, enfoca el primer control (o `[data-autofocus]`),
 * cicla Tab/Shift+Tab, cierra con Escape si hay `onClose` y devuelve el foco
 * al desactivarse. Soporta pilas (p. ej. un modal sobre otro modal).
 */
export function useFocusTrap<T extends HTMLElement>(
  active: boolean,
  containerRef: RefObject<T | null>,
  onClose?: () => void,
): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!active) return undefined;

    const previous = document.activeElement as HTMLElement | null;
    const entry: TrapEntry = {
      container: () => containerRef.current,
      onClose: onCloseRef.current ? () => onCloseRef.current?.() : undefined,
    };
    trapStack.push(entry);
    setKeyDownListener(true);

    const focusInitial = () => {
      const container = containerRef.current;
      if (!container) return;
      const preferred = container.querySelector<HTMLElement>('[data-autofocus]');
      const first = focusablesIn(container)[0];
      (preferred ?? first ?? container)?.focus();
    };
    focusInitial();

    // Algunos paneles (p. ej. el menú móvil) aplican su clase visible en un
    // efecto hermano o transición; reintentamos en el siguiente frame si el
    // foco todavía no entró al contenedor.
    let frame = 0;
    if (
      typeof requestAnimationFrame === 'function' &&
      trapStack[trapStack.length - 1] === entry
    ) {
      frame = requestAnimationFrame(() => {
        const container = containerRef.current;
        if (
          container &&
          trapStack[trapStack.length - 1] === entry &&
          !container.contains(document.activeElement)
        ) {
          focusInitial();
        }
      });
    }

    return () => {
      if (frame) cancelAnimationFrame(frame);
      const index = trapStack.indexOf(entry);
      if (index >= 0) trapStack.splice(index, 1);
      if (trapStack.length === 0) setKeyDownListener(false);
      if (previous && previous.isConnected) previous.focus();
    };
    // `onClose` se lee mediante ref para no re-ejecutar el trap en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, containerRef]);
}
