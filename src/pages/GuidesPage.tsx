import { useMemo } from 'react';
import { Link } from 'react-router';
import { ErrorState, LoadingState } from '../components/PageStates';
import { articlePublishedDate, sortPublishedArticles } from '../lib/editorial';
import { formatDate } from '../lib/format';
import { usePageMeta } from '../seo/usePageMeta';
import { useStore } from '../state/StoreContext';

export function GuidesPage() {
  const { status, error, articles, retry } = useStore();
  const published = useMemo(() => sortPublishedArticles(articles), [articles]);

  usePageMeta({
    title: 'Guías de cuidado',
    description:
      'Guías prácticas de bonsái: riego, poda, trasplante y sustratos explicados paso a paso por cultivadores.',
    path: '/guias',
  });

  if (status === 'loading') {
    return (
      <section className="flat-section">
        <div className="container">
          <LoadingState message="Cargando guías de cuidado…" />
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="flat-section">
        <div className="container">
          <ErrorState
            headingLevel="h1"
            title="No se pudieron cargar las guías"
            message={error ?? 'Ocurrió un error al leer el almacenamiento local.'}
            onRetry={retry}
          />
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
          <div className="row">
            {published.map((article) => (
              <div className="box col-lg-4 col-md-6" key={article.id}>
                <Link
                  to={`/guias/${article.slug}`}
                  className="flat-blog-item hover-img"
                  aria-label={`Leer guía: ${article.title}`}
                >
                  <div className="img-style">
                    <img
                      src={article.image}
                      alt={`Portada de la guía: ${article.title}`}
                      width={1200}
                      height={800}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="date-post">
                      <time dateTime={article.publishedAt ?? undefined}>
                        {formatDate(articlePublishedDate(article))}
                      </time>
                    </span>
                  </div>
                  <div className="content-box">
                    <div className="post-author">
                      <span className="fw-6">{article.author}</span>
                      <span>{article.category}</span>
                    </div>
                    <h6 className="title">{article.title}</h6>
                    <p className="description">{article.excerpt}</p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
