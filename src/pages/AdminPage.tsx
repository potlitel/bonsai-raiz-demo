import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { CategoriesSection } from '../components/admin/CategoriesSection';
import { ContentSection } from '../components/admin/ContentSection';
import { CouponsSection } from '../components/admin/CouponsSection';
import { DataSection } from '../components/admin/DataSection';
import { GreenhouseHero } from '../components/admin/GreenhouseHero';
import { GreenhouseSummary } from '../components/admin/GreenhouseSummary';
import { GuidesSection } from '../components/admin/GuidesSection';
import { OrdersSection } from '../components/admin/OrdersSection';
import { ProductsSection } from '../components/admin/ProductsSection';
import { ErrorState, LoadingState } from '../components/PageStates';
import { useGreenhouseData } from '../hooks/useGreenhouseData';
import {
  GREENHOUSE_ACTION_SECTIONS,
  GREENHOUSE_SECTIONS,
  parseGreenhouseAction,
  parseGreenhouseSection,
  type GreenhouseAction,
  type GreenhouseSectionId,
} from '../lib/greenhouse';
import { usePageMeta } from '../seo/usePageMeta';
import { useAuth } from '../state/AuthContext';

export function AdminPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const section = parseGreenhouseSection(searchParams.get('seccion'));
  const parsedAction = parseGreenhouseAction(searchParams.get('accion'));
  const activeAction =
    parsedAction && GREENHOUSE_ACTION_SECTIONS[parsedAction] === section
      ? parsedAction
      : null;

  const { status, error, data, kpis, reload, refreshAll, retry } = useGreenhouseData();

  usePageMeta({
    title: 'El invernadero',
    description:
      'Administrá productos, categorías, guías, pedidos, cupones y contenido del demo local de Bonsái & Raíz.',
    path: '/admin',
  });

  const navigateTo = useCallback(
    (nextSection: GreenhouseSectionId, action?: GreenhouseAction) => {
      const params = new URLSearchParams(searchParams);
      params.set('seccion', nextSection);
      if (action) params.set('accion', action);
      else params.delete('accion');
      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const clearAction = useCallback(() => {
    if (!searchParams.has('accion')) return;
    const params = new URLSearchParams(searchParams);
    params.delete('accion');
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  return (
    <section className="flat-section bonsai-greenhouse-page">
      <div className="container">
        <GreenhouseHero
          userName={user?.name ?? 'Administrador'}
          kpis={kpis}
          onNavigate={navigateTo}
        />

        <p className="bonsai-greenhouse-local-notice" role="note">
          <span className="icon icon-lockbox" aria-hidden="true" />
          <span>
            <strong>Administración local y demostrativa.</strong> Los cambios se guardan solo
            en el IndexedDB de este navegador: no hay backend multiusuario ni sincronización
            entre dispositivos. Usá el respaldo JSON de la sección Datos para mover los datos
            entre navegadores.
          </span>
        </p>

        <nav className="bonsai-greenhouse-nav-wrap" aria-label="Secciones de El invernadero">
          <ul className="bonsai-greenhouse-nav">
            {GREENHOUSE_SECTIONS.map((item) => {
              const active = section === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`bonsai-greenhouse-nav-item${active ? ' is-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigateTo(item.id)}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="bonsai-greenhouse-content">
          {status === 'loading' && (
            <LoadingState
              className="bonsai-greenhouse-state"
              spinnerClassName="bonsai-greenhouse-spinner"
              textClassName=""
              message="Cargando datos del invernadero…"
            />
          )}

          {status === 'error' && (
            <ErrorState
              className="bonsai-greenhouse-state is-error"
              title="No se pudieron cargar los datos"
              message={error ?? 'No se pudieron cargar los datos del invernadero.'}
              onRetry={retry}
            />
          )}

          {status === 'ready' && section === 'resumen' && (
            <section
              className="bonsai-greenhouse-section"
              aria-labelledby="greenhouse-summary-title"
            >
              <div className="bonsai-greenhouse-section-head">
                <div>
                  <p className="bonsai-greenhouse-card-eyebrow">Resumen</p>
                  <h2 id="greenhouse-summary-title" className="bonsai-greenhouse-section-title">
                    Salud de la tienda
                  </h2>
                  <p className="bonsai-greenhouse-section-lead">
                    Un vistazo rápido a tu catálogo, contenido y ventas. Los indicadores se
                    calculan con los datos reales de este navegador.
                  </p>
                </div>
              </div>
              <GreenhouseSummary data={data} kpis={kpis} onNavigate={navigateTo} />
            </section>
          )}

          {status === 'ready' && section === 'productos' && (
            <ProductsSection
              products={data.products}
              categories={data.categories}
              onRefresh={refreshAll}
              openCreate={activeAction === 'nuevo-producto'}
              onActionHandled={clearAction}
            />
          )}

          {status === 'ready' && section === 'categorias' && (
            <CategoriesSection
              categories={data.categories}
              products={data.products}
              onRefresh={refreshAll}
              openCreate={activeAction === 'nueva-categoria'}
              onActionHandled={clearAction}
            />
          )}

          {status === 'ready' && section === 'guias' && (
            <GuidesSection
              articles={data.articles}
              onRefresh={refreshAll}
              openCreate={activeAction === 'nueva-guia'}
              onActionHandled={clearAction}
            />
          )}

          {status === 'ready' && section === 'contenido' &&
            (data.content ? (
              <ContentSection content={data.content} onRefresh={refreshAll} />
            ) : (
              <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-content-empty-title">
                <div className="bonsai-greenhouse-section-head">
                  <div>
                    <p className="bonsai-greenhouse-card-eyebrow">Home</p>
                    <h2 id="greenhouse-content-empty-title" className="bonsai-greenhouse-section-title">
                      Contenido
                    </h2>
                    <p className="bonsai-greenhouse-section-lead">
                      Editá las secciones de la Home con vista previa y guardado por sección.
                    </p>
                  </div>
                </div>
                <div className="bonsai-greenhouse-empty" role="alert">
                  <span className="icon icon-images" aria-hidden="true" />
                  <p className="fw-5">El contenido de la Home todavía no está disponible.</p>
                  <p className="bonsai-greenhouse-muted mt-8">
                    Restablecé el seed desde Datos o recargá la página para volver a intentarlo.
                  </p>
                </div>
              </section>
            ))}

          {status === 'ready' && section === 'cupones' && (
            <CouponsSection coupons={data.coupons} onRefresh={refreshAll} />
          )}

          {status === 'ready' && section === 'pedidos' && (
            <OrdersSection orders={data.orders} onRefresh={() => refreshAll()} />
          )}

          {status === 'ready' && section === 'datos' && (
            <DataSection onDataChanged={reload} />
          )}
        </div>
      </div>
    </section>
  );
}
