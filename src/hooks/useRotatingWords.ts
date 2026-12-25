import { useEffect, useRef, useState } from 'react';

const DEFAULT_INTERVAL = 2500;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Rota una lista de palabras cada `interval` ms replicando `animation_heading.js`
 * del template y fija el ancho de `.cd-words-wrapper` al texto más largo.
 */
export function useRotatingWords(words: readonly string[], interval = DEFAULT_INTERVAL) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const wordCount = words.length;
  const wordsKey = words.join('\u0000');

  useEffect(() => {
    setActiveIndex(0);
    if (wordCount <= 1 || prefersReducedMotion()) return;

    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % wordCount);
    }, interval);

    return () => window.clearInterval(timer);
  }, [wordCount, wordsKey, interval]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let cancelled = false;

    const measure = () => {
      const items = Array.from(wrapper.querySelectorAll<HTMLElement>('.item-text'));
      if (items.length === 0) return;
      const maxWidth = items.reduce((max, item) => {
        const width = item.getBoundingClientRect().width;
        return width > max ? width : max;
      }, 0);
      wrapper.style.width = maxWidth > 0 ? `${maxWidth}px` : '';
    };

    measure();

    const handleResize = () => measure();
    window.addEventListener('resize', handleResize);

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) measure();
        })
        .catch(() => {
          // La medición inicial y el listener de resize cubren el fallo.
        });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
    };
  }, [wordsKey, wordCount]);

  return {
    activeIndex: wordCount > 0 ? activeIndex % wordCount : 0,
    wrapperRef,
  };
}
