import { useEffect, useState } from 'react';

/** Aplica `mobile-menu-visible` al body mientras `open` sea true. */
export function useBodyMenuClass(open: boolean): void {
  useEffect(() => {
    document.body.classList.toggle('mobile-menu-visible', open);
    return () => {
      document.body.classList.remove('mobile-menu-visible');
    };
  }, [open]);
}

/** Detecta si hay scroll vertical por encima de `threshold`. */
export function useScrolled(threshold = 0): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > threshold);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [threshold]);

  return scrolled;
}
