import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { articlePublishedDate, sortPublishedArticles } from '../lib/editorial';
import { formatDate } from '../lib/format';
import { useStore } from '../state/StoreContext';

export function GuidesPage() {
  const { status, error, articles, settings, retry } = useStore();
  const published = useMemo(() => sortPublishedArticles(articles), [articles]);

  useEffect(() => {
    document.title = `Guías de cuidado — ${settings.name}`;
  }, [settings.name]);

  if (status === 'loading') {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando guías de cuidado…</p>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-notice" role="alert">
            <h1 className="h5 fw-7">No se pudieron cargar las guías</h1>
            <p>{error ?? 'Ocurrió un error al leer el almacenamiento local.'}</p>
            <button type="button" className="tf-btn primary" onClick={retry}>
              Reintentar
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flat-section bonsai-greenhouse-guides-page">
      <div className="container">
        <header className="bonsai-greenhouse-guides-header">
          <div className="text-subtitle text-primary">Guías de cuidado</div>
          <h1 className="h4 mt-4">Consejos para cultivar tu bonsái</h1>
          <p className="mt-12 text-variant-1">
            Aprendé a regar, podar y trasplantar con guías breves y prácticas de nuestro equipo
            de cultivadores.
          </p>
        </header>

        {published.length === 0 ? (
          <div className="bonsai-greenhouse-guides-empty" role="status">
            <span className="icon icon-bookmark" aria-hidden="true" />
            <h2 className="h5 mt-12">Todavía no hay guías publicadas</h2>
            <p className="mt-8 text-variant-1">
              Estamos preparando nuevas guías de cuidado. Mientras tanto, podés explorar el
              catálogo o volver al inicio.
            </p>
            <div className="bonsai-greenhouse-guides-empty-actions">
              <Link to="/catalogo" className="tf-btn primary">
                Explorar catálogo
              </Link>
              <Link to="/" className="tf-btn secondary">
                Volver al inicio
              </Link>
            </div>
          </div>
        ) : (
          <ul className="bonsai-greenhouse-guides-grid">
            {published.map((article) => (
              <li key={article.id}>
                <article
                  className={`bonsai-greenhouse-guide-card${
                    article.featured === 1 ? ' is-featured' : ''
                  }`}
                >
                  <Link
                    to={`/guias/${article.slug}`}
                    className="bonsai-greenhouse-guide-card-link"
                  >
                    <div className="bonsai-greenhouse-guide-card-media">
                      <img
                        src={article.image}
                        alt={`Guía: ${article.title}`}
                        width={600}
                        height={400}
                        loading="lazy"
                      />
                      <div className="bonsai-greenhouse-guide-card-badges">
                        {article.featured === 1 && (
                          <span className="bonsai-greenhouse-guide-featured-mark">
                            <span className="icon icon-star" aria-hidden="true" />
                            Destacada
                          </span>
                        )}
                        <time
                          className="bonsai-greenhouse-guide-card-date"
                          dateTime={article.publishedAt ?? undefined}
                        >
                          {formatDate(articlePublishedDate(article))}
                        </time>
                      </div>
                    </div>
                    <div className="bonsai-greenhouse-guide-card-body">
                      <p className="bonsai-greenhouse-guide-card-meta">
                        <span>{article.category}</span>
                        <span>Por {article.author}</span>
                        {article.readTime && <span>{article.readTime} de lectura</span>}
                      </p>
                      <h2 className="bonsai-greenhouse-guide-card-title">{article.title}</h2>
                      <p className="bonsai-greenhouse-guide-card-excerpt">{article.excerpt}</p>
                      <span className="bonsai-greenhouse-guide-card-cta">
                        Leer guía
                        <span className="icon icon-arrow-right2" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
