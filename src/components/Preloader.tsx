import { useEffect, useState } from 'react';
import { useStore } from '../state/StoreContext';

export function Preloader() {
  const { status } = useStore();
  const [visible, setVisible] = useState(true);
  const [hiding, setHiding] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setHiding(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (status !== 'ready' && status !== 'error') return;
    const timer = window.setTimeout(() => setHiding(true), 150);
    return () => window.clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (!hiding) return;
    const timer = window.setTimeout(() => setVisible(false), 450);
    return () => window.clearTimeout(timer);
  }, [hiding]);

  if (!visible) return null;

  return (
    <div
      className={`preload preload-container${hiding ? ' bonsai-preload-hide' : ''}`}
      aria-hidden="true"
    >
      <div className="boxes">
        <div className="box">
          <div />
          <div />
          <div />
          <div />
        </div>
        <div className="box">
          <div />
          <div />
          <div />
          <div />
        </div>
        <div className="box">
          <div />
          <div />
          <div />
          <div />
        </div>
        <div className="box">
          <div />
          <div />
          <div />
          <div />
        </div>
      </div>
    </div>
  );
}
