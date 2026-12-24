import { useEffect } from 'react';

/**
 * Reproduce las animaciones de entrada de WOW.js con IntersectionObserver.
 * Lee los elementos `.wow` del árbol (clases de animate.css como fadeInUpSmall)
 * y respeta prefers-reduced-motion.
 */
export function useReveal(deps: unknown[] = []): void {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.wow'));
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('bonsai-revealed'));
      return;
    }

    const animationName = (node: HTMLElement): string =>
      Array.from(node.classList).find((name) => name !== 'wow') ?? 'fadeIn';

    nodes.forEach((node) => node.classList.add('bonsai-reveal-init'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const node = entry.target as HTMLElement;
          node.classList.remove('bonsai-reveal-init');
          node.classList.add('animated', animationName(node));
          const delay = node.dataset.wowDelay;
          if (delay) node.style.animationDelay = delay;
          const duration = node.dataset.wowDuration;
          if (duration) node.style.animationDuration = duration;
          observer.unobserve(node);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
