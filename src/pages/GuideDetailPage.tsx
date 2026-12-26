import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { BonsaiCard } from '../components/BonsaiCard';
import { GuideArticleView } from '../components/GuideArticleView';
import { EmptyState, ErrorState, LoadingState } from '../components/PageStates';
import { articlesRepository } from '../db/repositories';
import { articlePublishedDate } from '../lib/editorial';
import { formatDate } from '../lib/format';
import { usePageMeta } from '../seo/usePageMeta';
import { useStore } from '../state/StoreContext';
import type { Article, Product } from '../types';

type DetailState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'not-found' }
  | { kind: 'ready'; article: Article; related: Article[] };

const MAX_RECOMMENDED = 3;

function pickRecommendedProducts(
  products: Product[],
  guideProductIds: string[] | undefined,
): Product[] {
  const chosen: Product[] = [];
  const seen = new Set<string>();
  const push = (product: Product | undefined) => {
    if (!product || seen.has(product.id) || chosen.length >= MAX_RECOMMENDED) return;
    seen.add(product.id);
    chosen.push(product);
  };

  for (const id of guideProductIds ?? []) {
    push(products.find((product) => product.id === id));
  }
  for (const product of products) {
    if (product.featured === 1) push(product);
  }
  for (const product of products) {
    push(product);
  }
  return chosen;
}

export function GuideDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { status, error, db, retry, products, categories, content } = useStore();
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
        const article = await articlesRepository.getBySlug(db, slug);
        if (cancelled) return;
        if (!article) {
          setState({ kind: 'not-found' });
          return;
        }
        const related = await articlesRepository.listRelated(db, slug, 2);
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

  const recommended = useMemo(
    () => pickRecommendedProducts(products, content?.guideProducts),
    [products, content],
  );
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  usePageMeta({
    title:
      state.kind === 'ready'
        ? state.article.title
        : state.kind === 'not-found'
          ? 'Guía no encontrada'
          : state.kind === 'loading'
            ? 'Guía'
            : 'Guías de cuidado',
    description:
      state.kind === 'ready'
        ? state.article.excerpt
        : 'Guías prácticas de bonsái: riego, poda, trasplante y sustratos explicados paso a paso.',
    path: `/guias/${slug ?? ''}`,
    image: state.kind === 'ready' ? state.article.image : undefined,
    type: 'article',
  });

  if (state.kind === 'loading') {
    return (
      <section className="flat-section">
        <div className="container">
          <LoadingState message="Cargando guía…" />
        </div>
      </section>
    );
  }

  if (state.kind === 'error') {
    return (
      <section className="flat-section">
        <div className="container">
          <ErrorState
            headingLevel="h1"
            title="No se pudo cargar la guía"
            message={state.message}
            onRetry={retry}
          />
        </div>
      </section>
    );
  }

  if (state.kind === 'not-found') {
    return (
      <section className="flat-section">
        <div className="container">
          <EmptyState
            className="bonsai-notice bonsai-greenhouse-guide-not-found"
            headingLevel="h1"
            headingClassName="h4 mt-4"
            eyebrow="Guías"
            title="Guía no encontrada"
            message="La guía que buscás no existe o dejó de estar publicada."
          >
            <div className="bonsai-greenhouse-guides-empty-actions">
              <Link to="/guias" className="tf-btn primary">
                Ver todas las guías
              </Link>
              <Link to="/" className="tf-btn secondary">
                Volver al inicio
              </Link>
            </div>
          </EmptyState>
        </div>
      </section>
    );
  }

  const { article, related } = state;

  return (
    <>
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
              <div className="row">
                {related.map((relatedArticle) => (
                  <div className="box col-md-6" key={relatedArticle.id}>
                    <Link
                      to={`/guias/${relatedArticle.slug}`}
                      className="flat-blog-item hover-img"
                      aria-label={`Leer guía: ${relatedArticle.title}`}
                    >
                      <div className="img-style">
                        <img
                          src={relatedArticle.image}
                          alt={`Portada de la guía: ${relatedArticle.title}`}
                          width={1200}
                          height={800}
                          loading="lazy"
                          decoding="async"
                        />
                        <span className="date-post">
                          <time dateTime={relatedArticle.publishedAt ?? undefined}>
                            {formatDate(articlePublishedDate(relatedArticle))}
                          </time>
                        </span>
                      </div>
                      <div className="content-box">
                        <div className="post-author">
                          <span className="fw-6">{relatedArticle.author}</span>
                          <span>{relatedArticle.category}</span>
                        </div>
                        <h3 className="title h6">{relatedArticle.title}</h3>
                        <p className="description">{relatedArticle.excerpt}</p>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>

      {recommended.length > 0 && (
        <section
          className="flat-section bonsai-greenhouse-guide-products"
          aria-labelledby="guide-products-title"
        >
          <div className="container">
            <div className="box-title text-center">
              <div className="text-subtitle text-primary">Para tu próximo cuidado</div>
              <h2 id="guide-products-title" className="h4 mt-4">
                Productos recomendados
              </h2>
            </div>
            <div className="row">
              {recommended.map((product) => (
                <div className="col-xl-4 col-lg-4 col-md-6" key={product.id}>
                  <BonsaiCard
                    product={product}
                    category={categoryById.get(product.categoryId)}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
