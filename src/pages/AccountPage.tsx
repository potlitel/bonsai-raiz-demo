import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ordersRepository } from '../db/ordersRepository';
import { formatDate, formatUsd } from '../lib/format';
import { productImage } from '../lib/product';
import type { OrderRecord } from '../types';
import { useAuth } from '../state/AuthContext';
import { useFavorites } from '../state/FavoritesContext';
import { useStore } from '../state/StoreContext';

export function AccountPage() {
  const { settings, db, status, products } = useStore();
  const { user, logout } = useAuth();
  const { favorites, loading: favoritesLoading } = useFavorites();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => {
    document.title = `Mi cuenta — ${settings.name}`;
  }, [settings.name]);

  useEffect(() => {
    if (status !== 'ready' || !db || !user) return undefined;
    let cancelled = false;
    setOrdersLoading(true);
    ordersRepository
      .listByOwner(db, user.id)
      .then((loaded) => {
        if (cancelled) return;
        setOrders(loaded);
        setOrdersLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setOrders([]);
        setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [db, status, user]);

  // ProtectedRoute garantiza user en esta página.
  if (!user) return null;

  const productById = new Map(products.map((product) => [product.id, product]));
  const favoriteProducts = favorites
    .map((favorite) => productById.get(favorite.productId))
    .filter((product) => product !== undefined);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <section className="flat-section bonsai-account-page">
      <div className="container">
        <div className="bonsai-account-header">
          <div>
            <div className="text-subtitle text-primary">Cuenta</div>
            <h1 className="mt-4">Hola, {user.name}</h1>
            <p className="mt-12 text-variant-1">
              {user.email} · {user.role === 'admin' ? 'Administrador' : 'Cliente'} · Miembro
              desde {formatDate(user.createdAt)}
            </p>
          </div>
          <button type="button" className="tf-btn secondary" onClick={() => void handleLogout()}>
            Cerrar sesión
          </button>
        </div>

        <div className="flat-account bg-surface bonsai-account-card">
          <h2 className="title">Mis pedidos</h2>
          {ordersLoading && (
            <p className="mt-12 text-variant-1" role="status">
              Cargando pedidos…
            </p>
          )}
          {!ordersLoading && orders.length === 0 && (
            <div className="bonsai-empty-state" role="status">
              <p className="fw-5">Todavía no tienes pedidos.</p>
              <p className="text-variant-1 mt-8">
                Cuando confirmes una compra en el checkout, aparecerá acá con su estado.
              </p>
              <Link to="/catalogo" className="tf-btn primary mt-20">
                Explorar catálogo
              </Link>
            </div>
          )}
          {!ordersLoading && orders.length > 0 && (
            <ul className="bonsai-account-orders">
              {orders.map((order) => (
                <li key={order.id}>
                  <Link to={`/pedido/${order.id}`} className="bonsai-account-order">
                    <span className="bonsai-account-order-main">
                      <strong>{order.id}</strong>
                      <span className="text-variant-1 caption-1">
                        {formatDate(order.createdAt)} · {order.items.length}{' '}
                        {order.items.length === 1 ? 'ítem' : 'ítems'}
                      </span>
                    </span>
                    <span className="bonsai-status-badge">{order.status}</span>
                    <strong>{formatUsd(order.totalCents)}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flat-account bg-surface bonsai-account-card">
          <h2 className="title">Mis favoritos</h2>
          {favoritesLoading && (
            <p className="mt-12 text-variant-1" role="status">
              Cargando favoritos…
            </p>
          )}
          {!favoritesLoading && favoriteProducts.length === 0 && (
            <div className="bonsai-empty-state" role="status">
              <p className="fw-5">Todavía no tienes favoritos.</p>
              <p className="text-variant-1 mt-8">
                Marcá el corazón en un producto para guardarlo en tu cuenta.
              </p>
              <Link to="/catalogo" className="tf-btn primary mt-20">
                Explorar catálogo
              </Link>
            </div>
          )}
          {!favoritesLoading && favoriteProducts.length > 0 && (
            <ul className="bonsai-account-favorites">
              {favoriteProducts.map((product) => (
                <li key={product.id}>
                  <Link to={`/producto/${product.slug}`} className="bonsai-account-favorite">
                    <img src={productImage(product)} alt={product.name} width={64} height={64} loading="lazy" />
                    <span>
                      <strong>{product.name}</strong>
                      <span className="text-variant-1 caption-1">
                        {product.species} · {formatUsd(product.priceCents)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
