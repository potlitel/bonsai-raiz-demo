import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { BonsaiCard } from '../components/BonsaiCard';
import { CatalogFilters } from '../components/CatalogFilters';
import { SortSelect } from '../components/SortSelect';
import { EmptyState, ErrorState } from '../components/PageStates';
import {
  PAGE_SIZE,
  SORT_OPTIONS,
  buildProductQueryFilters,
  catalogHeightBounds,
  catalogPriceBounds,
  hasActiveCatalogFilters,
  parseCatalogSearchParams,
  type CatalogFilterPatch,
} from '../lib/catalog';
import { usePageMeta } from '../seo/usePageMeta';
import { commerceErrorMessage } from '../state/commerceError';
import { useStore } from '../state/StoreContext';
import type { Product, ProductSort } from '../types';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { status, categories, products, repositories, retry } = useStore();
  const query = useMemo(() => parseCatalogSearchParams(searchParams), [searchParams]);

  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  usePageMeta({
    title: 'Catálogo',
    description:
      'Explorá el catálogo de bonsáis: filtrá por categoría, precio, dificultad y disponibilidad. Demo local con envío protegido.',
    path: '/catalogo',
  });

  useEffect(() => {
    if (status === 'error') {
      setLoading(false);
      setError(null);
      return undefined;
    }
    if (status !== 'ready' || !repositories) {
      setLoading(true);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    repositories.products
      .query(buildProductQueryFilters(query, categories))
      .then((loaded) => {
        if (cancelled) return;
        setResults(loaded);
        setLoading(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setResults([]);
        setError(commerceErrorMessage(loadError, 'No se pudo cargar el catálogo.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, repositories, query, categories, reloadTick]);

  const priceBounds = useMemo(() => catalogPriceBounds(products), [products]);
  const heightBounds = useMemo(() => catalogHeightBounds(products), [products]);
  const hasActiveFilters = hasActiveCatalogFilters(query);
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const updateQuery = useCallback(
    (patch: CatalogFilterPatch) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);

          if ('category' in patch) {
            const value = patch.category?.trim() ?? '';
            if (value) next.set('category', value);
            else next.delete('category');
          }
          if ('min' in patch) {
            if (patch.min === null || patch.min === undefined) next.delete('min');
            else next.set('min', String(Math.max(0, Math.round(patch.min))));
          }
          if ('max' in patch) {
            if (patch.max === null || patch.max === undefined) next.delete('max');
            else next.set('max', String(Math.max(0, Math.round(patch.max))));
          }
          if ('difficulty' in patch) {
            if (patch.difficulty) next.set('difficulty', patch.difficulty);
            else next.delete('difficulty');
          }
          if ('inStockOnly' in patch) {
            if (patch.inStockOnly) next.set('stock', '1');
            else next.delete('stock');
          }
          if ('q' in patch) {
            const value = patch.q?.trim() ?? '';
            if (value) next.set('q', value);
            else next.delete('q');
          }
          if ('age' in patch) {
            if (patch.age) next.set('age', patch.age);
            else next.delete('age');
          }
          if ('heightMinCm' in patch) {
            if (patch.heightMinCm === null || patch.heightMinCm === undefined) {
              next.delete('heightMin');
            } else {
              next.set('heightMin', String(Math.max(0, Math.round(patch.heightMinCm))));
            }
          }
          if ('heightMaxCm' in patch) {
            if (patch.heightMaxCm === null || patch.heightMaxCm === undefined) {
              next.delete('heightMax');
            } else {
              next.set('heightMax', String(Math.max(0, Math.round(patch.heightMaxCm))));
            }
          }
          if ('pot' in patch) {
            if (patch.pot) next.set('pot', patch.pot);
            else next.delete('pot');
          }
          if ('species' in patch) {
            const species = Array.from(new Set(patch.species ?? []));
            if (species.length > 0) next.set('species', species.join(','));
            else next.delete('species');
          }

          next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = useCallback(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams();
        const sort = previous.get('sort');
        if (
          sort &&
          sort !== 'relevancia' &&
          SORT_OPTIONS.some((option) => option.value === sort)
        ) {
          next.set('sort', sort);
        }
        return next;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  const changeSort = useCallback(
    (sort: ProductSort) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (sort === 'relevancia') next.delete('sort');
          else next.set('sort', sort);
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const submitSearch = useCallback(
    (q: string) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          const value = q.trim();
          if (value) next.set('q', value);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(query.page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleProducts = results.slice(startIndex, startIndex + PAGE_SIZE);

  useEffect(() => {
    if (loading || error || status !== 'ready' || query.page <= totalPages) return;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }, [loading, error, status, query.page, totalPages, setSearchParams]);

  const changePage = useCallback(
    (page: number) => {
      const target = Math.max(1, Math.min(totalPages, page));
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (target <= 1) next.delete('page');
          else next.set('page', String(target));
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams, totalPages],
  );

  if (status === 'error') {
    return (
      <section className="flat-section bonsai-catalog-page">
        <div className="container">
          <ErrorState
            headingLevel="h1"
            headingClassName="h4 mt-4"
            eyebrow="Catálogo"
            title="No se pudo cargar el catálogo"
            message="Este demo necesita el almacenamiento local del navegador para mostrar los bonsáis."
            onRetry={retry}
          />
        </div>
      </section>
    );
  }

  const categoryHref = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('category', slug);
    else next.delete('category');
    next.delete('page');
    const queryString = next.toString();
    return queryString ? `/catalogo?${queryString}` : '/catalogo';
  };

  const resultsLabel = loading
    ? 'Cargando catálogo…'
    : results.length === 0
      ? '0 bonsáis encontrados'
      : `Mostrando ${startIndex + 1}–${Math.min(startIndex + PAGE_SIZE, results.length)} de ${results.length} bonsáis`;

  return (
    <section className="flat-section flat-recommended bonsai-catalog-page">
      <div className="container">
        <div className="text-center">
          <h1 className="visually-hidden">Catálogo de bonsáis</h1>
          <div className="text-subtitle text-primary">Catálogo</div>
          <h4 className="mt-4">Bonsáis para cada espacio</h4>
        </div>

        <div className="flat-tab-recommended">
          <ul
            className="nav-tab-recommended justify-content-center"
            aria-label="Filtrar por categoría"
          >
            <li className="nav-tab-item">
              <Link
                to={categoryHref('')}
                replace
                className={`nav-link-item${query.category === '' ? ' active' : ''}`}
                aria-current={query.category === '' ? 'page' : undefined}
              >
                Todos
              </Link>
            </li>
            {categories.map((category) => {
              const active = query.category === category.slug;
              return (
                <li className="nav-tab-item" key={category.id}>
                  <Link
                    to={categoryHref(category.slug)}
                    replace
                    className={`nav-link-item${active ? ' active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                  >
                    {category.name}
                  </Link>
                </li>
              );
            })}
          </ul>

          <CatalogFilters
            categories={categories}
            query={query}
            priceBounds={priceBounds}
            heightBounds={heightBounds}
            hasActiveFilters={hasActiveFilters}
            onChange={updateQuery}
            onSearchSubmit={submitSearch}
            onClear={clearFilters}
          />

          <div className="tab-content">
            <div className="tab-pane fade active show">
              <div className="box-title-listing style-1">
                <p className="bonsai-results-count" role="status" aria-live="polite">
                  {resultsLabel}
                </p>
                <div className="box-filter-tab">
                  <SortSelect value={query.sort} onChange={changeSort} />
                </div>
              </div>

              {loading && (
                <div role="status" aria-live="polite">
                  <span className="visually-hidden">Cargando catálogo…</span>
                  <div className="row" aria-hidden="true">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <div className="col-xl-4 col-lg-6 col-md-6" key={index}>
                        <div className="homeya-box bonsai-skeleton-card">
                          <div className="bonsai-skeleton-media" />
                          <div className="content">
                            <div className="bonsai-skeleton-line bonsai-skeleton-line--title" />
                            <div className="bonsai-skeleton-line" />
                            <div className="bonsai-skeleton-line bonsai-skeleton-line--short" />
                          </div>
                          <div className="archive-bottom d-flex justify-content-between align-items-center">
                            <div className="bonsai-skeleton-line bonsai-skeleton-line--short" />
                            <div className="bonsai-skeleton-line bonsai-skeleton-line--price" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!loading && error && (
                <ErrorState
                  title="No se pudo cargar el catálogo"
                  message={error}
                  onRetry={() => setReloadTick((value) => value + 1)}
                />
              )}

              {!loading && !error && results.length === 0 && (
                <EmptyState
                  className="bonsai-notice bonsai-catalog-empty"
                  iconClassName="icon icon-search"
                  title="No encontramos bonsáis con esos filtros"
                  message="Probá ampliar el rango de precio o altura, cambiar edad, maceta, especies o dificultad, o revisar la búsqueda."
                  actionLabel="Limpiar filtros"
                  onAction={clearFilters}
                />
              )}

              {!loading && !error && results.length > 0 && (
                <>
                  <div className="row">
                    {visibleProducts.map((product) => (
                      <div key={product.id} className="col-xl-4 col-lg-6 col-md-6">
                        <BonsaiCard
                          product={product}
                          category={categoryById.get(product.categoryId)}
                        />
                      </div>
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <nav
                      className="wd-navigation bonsai-pagination"
                      aria-label="Paginación del catálogo"
                    >
                      <button
                        type="button"
                        className="nav-item"
                        aria-label="Página anterior"
                        disabled={currentPage <= 1}
                        onClick={() => changePage(currentPage - 1)}
                      >
                        <span className="icon icon-arr-l" aria-hidden="true" />
                      </button>
                      {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                        <button
                          key={page}
                          type="button"
                          className={`nav-item${page === currentPage ? ' active' : ''}`}
                          aria-label={`Página ${page}`}
                          aria-current={page === currentPage ? 'page' : undefined}
                          onClick={() => changePage(page)}
                        >
                          {page}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="nav-item"
                        aria-label="Página siguiente"
                        disabled={currentPage >= totalPages}
                        onClick={() => changePage(currentPage + 1)}
                      >
                        <span className="icon icon-arr-r" aria-hidden="true" />
                      </button>
                    </nav>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
