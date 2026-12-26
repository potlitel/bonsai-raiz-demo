import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { GuideArticleView } from '../components/GuideArticleView';
import { articlesRepository } from '../db/repositories';
import { articlePublishedDate } from '../lib/editorial';
import { formatDate } from '../lib/format';
import { useStore } from '../state/StoreContext';
import type { Article } from '../types';

type DetailState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'not-found' }
  | { kind: 'ready'; article: Article; related: Article[] };

export function GuideDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { status, error, db, settings, retry } = useStore();
  const [state, setState] = useState<DetailState>({ kind: 'loading' });

  useEffect(() => {
    if (status === 'loading') {
      setState({ kind: 'loading' });
      return undefined;
    }
    if (status === 'error') {
      setState({
        kind: 'error',
        message: error ?? 'No se pudo abrir el almacenamiento local.',
      });
      return undefined;
    }
    if (!db || !slug) {
      setState({ kind: 'not-found' });
      return undefined;
    }

    let cancelled = false;
    setState({ kind: 'loading' });
    void (async () => {
      try {
        const article = await articlesRepository.getPublishedBySlug(db, slug);
        if (cancelled) return;
        if (!article) {
          setState({ kind: 'not-found' });
          return;
        }
        const related = await articlesRepository.listRelatedPublished(
          db,
          article.category,
          article.id,
          3,
        );
        if (cancelled) return;
        setState({ kind: 'ready', article, related });
      } catch (loadError) {
        if (cancelled) return;
        setState({
          kind: 'error',
          message:
            loadError instanceof Error && loadError.message.trim()
              ? loadError.message
              : 'No se pudo cargar la guía.',
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [db, slug, status, error]);

  useEffect(() => {
    if (state.kind === 'ready') {
      document.title = `${state.article.title} — ${settings.name}`;
    } else if (state.kind === 'not-found') {
      document.title = `Guía no encontrada — ${settings.name}`;
    } else if (state.kind === 'loading') {
      document.title = `Guía — ${settings.name}`;
    } else {
      document.title = `Guías de cuidado — ${settings.name}`;
    }
  }, [state, settings.name]);

  if (state.kind === 'loading') {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando guía…</p>
          </div>
        </div>
      </section>
    );
  }

  if (state.kind === 'error') {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-notice" role="alert">
            <h1 className="h5 fw-7">No se pudo cargar la guía</h1>
            <p>{state.message}</p>
            <button type="button" className="tf-btn primary" onClick={retry}>
              Reintentar
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (state.kind === 'not-found') {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-notice bonsai-greenhouse-guide-not-found">
            <div className="text-subtitle text-primary">Guías</div>
            <h1 className="h4 mt-4">Guía no encontrada</h1>
            <p className="mt-12 text-variant-1">
              La guía que buscás no existe o dejó de estar publicada.
            </p>
            <div className="bonsai-greenhouse-guides-empty-actions">
              <Link to="/guias" className="tf-btn primary">
                Ver todas las guías
              </Link>
              <Link to="/" className="tf-btn secondary">
                Volver al inicio
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { article, related } = state;

  return (
    <section className="flat-section bonsai-greenhouse-guide-detail-page">
      <div className="container">
        <nav className="bonsai-greenhouse-guide-breadcrumb" aria-label="Migas de pan">
          <Link to="/guias">
            <span className="icon icon-arrow-left2" aria-hidden="true" />
            Todas las guías
          </Link>
        </nav>

        <GuideArticleView article={article} />

        {related.length > 0 && (
          <section
            className="bonsai-greenhouse-guide-related"
            aria-labelledby="guide-related-title"
          >
            <div className="bonsai-greenhouse-guide-related-head">
              <div className="text-subtitle text-primary">Seguí leyendo</div>
              <h2 id="guide-related-title" className="h5 mt-4">
                Guías relacionadas
              </h2>
            </div>
            <ul className="bonsai-greenhouse-guide-related-grid">
              {related.map((relatedArticle) => (
                <li key={relatedArticle.id}>
                  <article className="bonsai-greenhouse-guide-related-card">
                    <Link
                      to={`/guias/${relatedArticle.slug}`}
                      className="bonsai-greenhouse-guide-related-link"
                    >
                      <div className="bonsai-greenhouse-guide-related-media">
                        <img
                          src={relatedArticle.image}
                          alt={`Guía: ${relatedArticle.title}`}
                          width={480}
                          height={300}
                          loading="lazy"
                        />
                      </div>
                      <div className="bonsai-greenhouse-guide-related-body">
                        <p className="bonsai-greenhouse-guide-related-meta">
                          <span>{relatedArticle.category}</span>
                          <time
                            dateTime={relatedArticle.publishedAt ?? undefined}
                          >
                            {formatDate(articlePublishedDate(relatedArticle))}
                          </time>
                        </p>
                        <h3 className="bonsai-greenhouse-guide-related-title">
                          {relatedArticle.title}
                        </h3>
                        <p className="bonsai-greenhouse-guide-related-excerpt">
                          {relatedArticle.excerpt}
                        </p>
                      </div>
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </section>
  );
}
