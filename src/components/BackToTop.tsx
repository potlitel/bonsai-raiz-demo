import { useEffect, useState } from 'react';
import { useScrolled } from '../hooks/useUi';

const CIRCUMFERENCE = 307.919;

export function BackToTop() {
  const active = useScrolled(200);
  const [offset, setOffset] = useState(CIRCUMFERENCE);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(window.scrollY / scrollable, 1) : 0;
      setOffset(CIRCUMFERENCE * (1 - progress));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const goTop = () => {
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <div
      className={`progress-wrap${active ? ' active-progress' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Volver arriba"
      onClick={goTop}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          goTop();
        }
      }}
    >
      <svg
        className="progress-circle svg-content"
        width="100%"
        height="100%"
        viewBox="-1 -1 102 102"
      >
        <path
          d="M50,1 a49,49 0 0,1 0,98 a49,49 0 0,1 0,-98"
          style={{
            transition: 'stroke-dashoffset 10ms linear 0s',
            strokeDasharray: `${CIRCUMFERENCE}, ${CIRCUMFERENCE}`,
            strokeDashoffset: offset,
          }}
        />
      </svg>
    </div>
  );
}
