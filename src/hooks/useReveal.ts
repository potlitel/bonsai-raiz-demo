import { useEffect } from 'react';

const OBSERVER_OPTIONS: IntersectionObserverInit = {
  threshold: 0.12,
  rootMargin: '0px 0px -40px 0px',
};

function getAnimationClass(node: HTMLElement): string {
  const classes = Array.from(node.classList);
  const wowIndex = classes.indexOf('wow');
  if (wowIndex >= 0) {
    const next = classes.slice(wowIndex + 1).find((name) => !name.startsWith('bonsai-'));
    if (next) return next;
  }
  return 'fadeIn';
}

function reveal(node: HTMLElement, animate = true): void {
  node.classList.remove('bonsai-reveal-init');
  if (node.classList.contains('bonsai-revealed') || node.classList.contains('animated')) return;

  if (animate) {
    const animationClass = getAnimationClass(node);
    node.classList.add('animated', animationClass);
    const delay = node.dataset.wowDelay;
    if (delay) node.style.animationDelay = delay;
    const duration = node.dataset.wowDuration;
    if (duration) node.style.animationDuration = duration;
  }

  node.classList.add('bonsai-revealed');
}

/**
 * Reproduce las animaciones de entrada de WOW.js con IntersectionObserver.
 * Los `.wow` fuera de Swiper se observan individualmente; los internos se
 * agrupan por carrusel y se revelan cuando la raíz del carrusel entra en
 * viewport verticalmente, ya que el recorte horizontal impide que las slides
 * fuera de vista intersecten. Respeta prefers-reduced-motion.
 */
export function useReveal(deps: unknown[] = []): void {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.wow'));
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => reveal(node, false));
      return;
    }

    const pending = nodes.filter(
      (node) =>
        !node.classList.contains('bonsai-revealed') && !node.classList.contains('animated'),
    );
    if (pending.length === 0) return;

    pending.forEach((node) => node.classList.add('bonsai-reveal-init'));

    const observers: IntersectionObserver[] = [];

    const individualObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const node = entry.target as HTMLElement;
        reveal(node);
        observer.unobserve(node);
      });
    }, OBSERVER_OPTIONS);
    observers.push(individualObserver);

    const grouped = new Map<HTMLElement, HTMLElement[]>();

    pending.forEach((node) => {
      const carousel = node.closest<HTMLElement>('.swiper');
      if (!carousel) {
        individualObserver.observe(node);
        return;
      }
      const group = grouped.get(carousel);
      if (group) group.push(node);
      else grouped.set(carousel, [node]);
    });

    grouped.forEach((groupNodes, carousel) => {
      const carouselObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          groupNodes.forEach((node) => reveal(node));
          observer.unobserve(carousel);
        });
      }, OBSERVER_OPTIONS);
      observers.push(carouselObserver);
      carouselObserver.observe(carousel);
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
