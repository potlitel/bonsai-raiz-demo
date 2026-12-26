import { useState } from 'react';

export const DEMO_BANNER_STORAGE_KEY = 'bonsai-demo-banner-dismissed';

function isBannerDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DEMO_BANNER_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function DemoBanner() {
  const [visible, setVisible] = useState(() => !isBannerDismissed());

  if (!visible) return null;

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(DEMO_BANNER_STORAGE_KEY, '1');
    } catch {
      // Si sessionStorage está bloqueado, el aviso vuelve a mostrarse sin romper la app.
    }
    setVisible(false);
  };

  return (
    <div className="bonsai-demo-banner" role="region" aria-label="Aviso de demostración local">
      <p className="bonsai-demo-banner-text">
        <span className="bonsai-demo-banner-tag">Demo local:</span>{' '}
        tus datos se guardan solo en este navegador. Los pedidos y pagos son simulados.
      </p>
      <button
        type="button"
        className="bonsai-demo-banner-close"
        onClick={handleDismiss}
        aria-label="Cerrar aviso de demo local"
      >
        <span className="icon icon-close2" aria-hidden="true" />
      </button>
    </div>
  );
}
