import { Link } from 'react-router';
import { usePageMeta } from '../seo/usePageMeta';

export function NotFoundPage() {
  usePageMeta({
    title: 'Página no encontrada',
    description:
      'La página que buscás no existe o cambió de lugar. Volvé al inicio de la demo local de Bonsái & Raíz.',
    path: window.location.pathname,
    noindex: true,
  });

  return (
    <section className="flat-section">
      <div className="container">
        <div className="text-center bonsai-notice">
          <div className="text-subtitle text-primary">Error 404</div>
          <h1 className="h4 mt-4">No encontramos esta página</h1>
          <p className="mt-12 text-variant-1">
            La dirección que buscás no existe o cambió de lugar.
          </p>
          <Link to="/" className="tf-btn primary mt-20">
            Volver al inicio
          </Link>
        </div>
      </div>
    </section>
  );
}
