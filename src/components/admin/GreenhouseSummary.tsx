import type { GreenhouseData } from '../../hooks/useGreenhouseData';
import { formatUsd } from '../../lib/format';
import type { GreenhouseKpis, GreenhouseSectionId } from '../../lib/greenhouse';

interface GreenhouseSummaryProps {
  data: GreenhouseData;
  kpis: GreenhouseKpis;
  onNavigate: (section: GreenhouseSectionId) => void;
}

export function GreenhouseSummary({ data, kpis, onNavigate }: GreenhouseSummaryProps) {
  const recentOrders = data.orders.slice(0, 4);
  const lowStock = data.products
    .filter((product) => product.status === 'publicado' && product.stock <= 2)
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name, 'es'))
    .slice(0, 4);

  return (
    <div className="bonsai-greenhouse-summary">
      <div className="bonsai-greenhouse-summary-grid">
        <article className="bonsai-greenhouse-card bonsai-greenhouse-summary-card">
          <div className="bonsai-greenhouse-card-head">
            <div>
              <p className="bonsai-greenhouse-card-eyebrow">Catálogo</p>
              <h2 className="bonsai-greenhouse-card-title">Productos y stock</h2>
            </div>
            <button
              type="button"
              className="tf-btn secondary bonsai-greenhouse-link-btn"
              onClick={() => onNavigate('productos')}
            >
              Ir a productos
            </button>
          </div>
          <dl className="bonsai-greenhouse-summary-stats">
            <div>
              <dt>Publicados</dt>
              <dd>
                {kpis.publishedProducts} de {kpis.totalProducts}
              </dd>
            </div>
            <div>
              <dt>Stock bajo</dt>
              <dd>{kpis.lowStockProducts}</dd>
            </div>
            <div>
              <dt>Categorías</dt>
              <dd>{data.categories.length}</dd>
            </div>
          </dl>
          {lowStock.length > 0 ? (
            <ul className="bonsai-greenhouse-mini-list">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <span>{product.name}</span>
                  <span className="bonsai-greenhouse-pill is-warning">
                    {product.stock} {product.stock === 1 ? 'unidad' : 'unidades'}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="bonsai-greenhouse-muted">No hay productos publicados con stock bajo.</p>
          )}
        </article>

        <article className="bonsai-greenhouse-card bonsai-greenhouse-summary-card">
          <div className="bonsai-greenhouse-card-head">
            <div>
              <p className="bonsai-greenhouse-card-eyebrow">Contenido</p>
              <h2 className="bonsai-greenhouse-card-title">Guías y beneficios</h2>
            </div>
            <button
              type="button"
              className="tf-btn secondary bonsai-greenhouse-link-btn"
              onClick={() => onNavigate('guias')}
            >
              Ir a guías
            </button>
          </div>
          <dl className="bonsai-greenhouse-summary-stats">
            <div>
              <dt>Guías publicadas</dt>
              <dd>
                {kpis.publishedArticles} de {kpis.totalArticles}
              </dd>
            </div>
            <div>
              <dt>Cupones activos</dt>
              <dd>
                {kpis.activeCoupons} de {kpis.totalCoupons}
              </dd>
            </div>
            <div>
              <dt>Secciones de Home</dt>
              <dd>{data.content ? Object.keys(data.content).length : 0}</dd>
            </div>
          </dl>
          <div className="bonsai-greenhouse-summary-links">
            <button type="button" className="bonsai-greenhouse-text-btn" onClick={() => onNavigate('contenido')}>
              Editar contenido de Home
            </button>
            <button type="button" className="bonsai-greenhouse-text-btn" onClick={() => onNavigate('cupones')}>
              Gestionar cupones
            </button>
          </div>
        </article>

        <article className="bonsai-greenhouse-card bonsai-greenhouse-summary-card">
          <div className="bonsai-greenhouse-card-head">
            <div>
              <p className="bonsai-greenhouse-card-eyebrow">Ventas</p>
              <h2 className="bonsai-greenhouse-card-title">Pedidos recientes</h2>
            </div>
            <button
              type="button"
              className="tf-btn secondary bonsai-greenhouse-link-btn"
              onClick={() => onNavigate('pedidos')}
            >
              Ir a pedidos
            </button>
          </div>
          <dl className="bonsai-greenhouse-summary-stats">
            <div>
              <dt>Por atender</dt>
              <dd>{kpis.pendingOrders}</dd>
            </div>
            <div>
              <dt>Ingresos</dt>
              <dd>{formatUsd(kpis.revenueCents)}</dd>
            </div>
            <div>
              <dt>Total pedidos</dt>
              <dd>{data.orders.length}</dd>
            </div>
          </dl>
          {recentOrders.length > 0 ? (
            <ul className="bonsai-greenhouse-mini-list">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <span>
                    {order.id} · {order.customerName}
                  </span>
                  <span>{formatUsd(order.totalCents)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="bonsai-greenhouse-muted">Todavía no hay pedidos confirmados.</p>
          )}
        </article>
      </div>
    </div>
  );
}
