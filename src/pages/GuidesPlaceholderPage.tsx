import { useEffect } from 'react';
import { Link, useParams } from 'react-router';

export function GuidesPlaceholderPage() {
  const { slug } = useParams<{ slug?: string }>();
  const title = slug ? 'Guía de cuidados' : 'Guías de cuidado';
  const heading = slug ? 'Detalle de la guía' : 'Guías de cuidado';

  useEffect(() => {
    document.title = `${title} — Bonsái & Raíz`;
  }, [title]);

  return (
    <section className="flat-section">
      <div className="container">
        <div className="text-center bonsai-notice">
          <div className="text-subtitle text-primary">Guías</div>
          <h1 className="h4 mt-4">{heading}</h1>
          <p className="mt-12 text-variant-1">
            El contenido completo de las guías está disponible en la siguiente fase.
          </p>
          {slug && (
            <div className="bonsai-placeholder-list">
              <span className="bonsai-placeholder-chip">Guía: {slug}</span>
            </div>
          )}
          <Link to="/" className="tf-btn primary mt-20">
            Volver al inicio
          </Link>
        </div>
      </div>
    </section>
  );
}
