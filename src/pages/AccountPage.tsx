import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { couponsRepository } from '../db/couponsRepository';
import { ordersRepository } from '../db/ordersRepository';
import { formatDate, formatUsd } from '../lib/format';
import { difficultyLabel, productFlags, productImage } from '../lib/product';
import type { CouponRecord, OrderRecord, OrderStatus, Product } from '../types';
import { commerceErrorMessage } from '../state/commerceError';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { useFavorites } from '../state/FavoritesContext';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';

type OrderFilter = 'todos' | 'en-curso' | 'entregados' | 'cancelados';

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const ORDER_STATUS_HINTS: Record<OrderStatus, string> = {
  pendiente: 'Recibimos tu pedido y estamos preparando el embalaje.',
  confirmado: 'Tu pedido está confirmado y listo para salir del vivero.',
  enviado: 'Tu bonsái ya viaja hacia su nuevo hogar.',
  entregado: 'Tu bonsái ya está en casa. ¡A disfrutarlo!',
  cancelado: 'Este pedido fue cancelado y el stock volvió al catálogo.',
};

const TRACK_STEPS: OrderStatus[] = ['pendiente', 'confirmado', 'enviado', 'entregado'];

const ORDER_FILTERS: { id: OrderFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'en-curso', label: 'En curso' },
  { id: 'entregados', label: 'Entregados' },
  { id: 'cancelados', label: 'Cancelados' },
];

const shortDateFormatter = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
});

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const initials = parts.map((part) => part.charAt(0).toLocaleUpperCase('es')).join('');
  return initials || 'B';
}

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function roleLabelOf(role: 'admin' | 'customer'): string {
  return role === 'admin' ? 'Administrador' : 'Cliente';
}

function matchesOrderFilter(status: OrderStatus, filter: OrderFilter): boolean {
  if (filter === 'todos') return true;
  if (filter === 'en-curso') {
    return status === 'pendiente' || status === 'confirmado' || status === 'enviado';
  }
  if (filter === 'entregados') return status === 'entregado';
  return status === 'cancelado';
}

function estimatedDeliveryLabel(order: OrderRecord): string | null {
  if (order.status === 'entregado' || order.status === 'cancelado') return null;
  const created = new Date(order.createdAt);
  if (Number.isNaN(created.getTime())) return null;
  const days = order.shippingMethod === 'express' ? 2 : 5;
  const estimated = new Date(created);
  estimated.setDate(estimated.getDate() + days);
  return shortDateFormatter.format(estimated);
}

function gardenerLevel(deliveredCount: number): {
  name: string;
  progress: number;
  hint: string;
} {
  if (deliveredCount >= 6) {
    return {
      name: 'Maestro bonsái',
      progress: 100,
      hint: 'Tu constancia hizo crecer un jardín entero.',
    };
  }
  if (deliveredCount >= 3) {
    const remaining = 6 - deliveredCount;
    return {
      name: 'Cultivador',
      progress: Math.round(((deliveredCount - 3) / 3) * 100),
      hint: `${remaining} ${remaining === 1 ? 'entrega' : 'entregas'} más para ser Maestro bonsái.`,
    };
  }
  if (deliveredCount >= 1) {
    const remaining = 3 - deliveredCount;
    return {
      name: 'Aprendiz',
      progress: Math.round(((deliveredCount - 1) / 2) * 100),
      hint: `${remaining} ${remaining === 1 ? 'entrega' : 'entregas'} más para ser Cultivador.`,
    };
  }
  return {
    name: 'Primer brote',
    progress: 0,
    hint: 'Con tu primer pedido entregado empieza a crecer tu nivel.',
  };
}

function heroMessage(
  activeOrders: number,
  deliveredOrders: number,
  ordersCount: number,
  favoritesCount: number,
): string {
  if (activeOrders > 0) {
    return `Tienes ${activeOrders} ${activeOrders === 1 ? 'pedido' : 'pedidos'} en preparación o camino a casa.`;
  }
  if (deliveredOrders > 0) {
    return 'Tu último pedido ya está en casa. Disfruta cada brote nuevo.';
  }
  if (favoritesCount > 0) {
    return `Tienes ${favoritesCount} ${favoritesCount === 1 ? 'planta guardada' : 'plantas guardadas'} para cuando quieras dar el próximo paso.`;
  }
  if (ordersCount > 0) {
    return 'Revisa el estado de tus pedidos y descubre nuevas plantas para tu colección.';
  }
  return 'Tu rincón verde empieza hoy: explora el catálogo y elige tu primer bonsái.';
}

interface OrderCardProps {
  order: OrderRecord;
  productById: Map<string, Product>;
  cartQtyByProductId: Map<string, number>;
  reorderBusy: boolean;
  reorderBlocked: boolean;
  onReorder: (order: OrderRecord) => void;
}

function OrderCard({
  order,
  productById,
  cartQtyByProductId,
  reorderBusy,
  reorderBlocked,
  onReorder,
}: OrderCardProps) {
  const totalUnits = order.items.reduce((total, item) => total + item.qty, 0);
  const eta = estimatedDeliveryLabel(order);
  const currentStep = TRACK_STEPS.indexOf(order.status);
  const visibleItems = order.items.slice(0, 3);
  const remainingItems = order.items.length - visibleItems.length;
  const safeId = order.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const titleId = `account-order-${safeId}-title`;
  const itemsSummary = order.items.map((item) => `${item.qty} × ${item.name}`).join(' · ');

  const availableUnits = order.items.reduce((total, item) => {
    const product = productById.get(item.productId);
    if (!product) return total;
    const inCart = cartQtyByProductId.get(product.id) ?? 0;
    return total + Math.max(0, Math.min(item.qty, product.stock - inCart));
  }, 0);
  const canReorder = availableUnits > 0;

  return (
    <article className="bonsai-account-order" aria-labelledby={titleId}>
      <header className="bonsai-account-order-head">
        <div>
          <h3 id={titleId} className="bonsai-account-order-id">
            {order.id}
          </h3>
          <p className="bonsai-account-order-date">
            <time dateTime={order.createdAt}>{formatDate(order.createdAt)}</time>
            <span aria-hidden="true">·</span>
            <span>
              {totalUnits} {totalUnits === 1 ? 'planta' : 'plantas'}
            </span>
          </p>
        </div>
        <span className={`bonsai-account-status is-${order.status}`}>
          <span className="bonsai-account-status-dot" aria-hidden="true" />
          {ORDER_STATUS_LABELS[order.status]}
        </span>
      </header>

      <div className="bonsai-account-order-products">
        <ul
          className="bonsai-account-order-thumbs"
          aria-label={`Productos del pedido ${order.id}`}
        >
          {visibleItems.map((item) => (
            <li key={item.productId} className="bonsai-account-order-thumb">
              <Link
                to={`/producto/${item.slug}`}
                aria-label={`${item.name}, cantidad ${item.qty}`}
              >
                <img src={item.image} alt="" width={48} height={48} loading="lazy" />
              </Link>
            </li>
          ))}
          {remainingItems > 0 && (
            <li
              className="bonsai-account-order-thumb-more"
              aria-label={`${remainingItems} ${remainingItems === 1 ? 'producto más' : 'productos más'}`}
            >
              +{remainingItems}
            </li>
          )}
        </ul>
        <p className="bonsai-account-order-items">{itemsSummary}</p>
        <p className="bonsai-account-order-total">
          {formatUsd(order.totalCents)}
          <span>Total</span>
        </p>
      </div>

      {order.status === 'cancelado' ? (
        <p className="bonsai-account-order-cancelled">{ORDER_STATUS_HINTS.cancelado}</p>
      ) : (
        <>
          <ol className="bonsai-account-track" aria-label={`Progreso del pedido ${order.id}`}>
            {TRACK_STEPS.map((step, index) => {
              const state =
                index < currentStep || order.status === 'entregado'
                  ? 'done'
                  : index === currentStep
                    ? 'current'
                    : 'todo';
              return (
                <li
                  key={step}
                  className={`bonsai-account-track-step is-${state}`}
                  aria-current={index === currentStep ? 'step' : undefined}
                >
                  <span className="bonsai-account-track-dot" aria-hidden="true">
                    {state === 'done' ? (
                      <span className="icon icon-tick" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span className="bonsai-account-track-label">
                    {ORDER_STATUS_LABELS[step]}
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="bonsai-account-order-meta">
            <p className="bonsai-account-order-hint">{ORDER_STATUS_HINTS[order.status]}</p>
            {eta && (
              <span className="bonsai-account-order-eta">
                <span className="icon icon-calendar" aria-hidden="true" />
                Entrega estimada: {eta}
              </span>
            )}
          </div>
        </>
      )}

      <footer className="bonsai-account-order-actions">
        <Link
          to={`/pedido/${order.id}`}
          className="bonsai-account-btn is-secondary is-small"
        >
          Ver detalle
        </Link>
        <button
          type="button"
          className="bonsai-account-btn is-primary is-small"
          onClick={() => onReorder(order)}
          disabled={reorderBusy || reorderBlocked || !canReorder}
          aria-busy={reorderBusy}
          title={!canReorder ? 'No hay stock disponible de estos productos' : undefined}
        >
          {reorderBusy ? 'Agregando…' : 'Volver a pedir'}
          {!canReorder && !reorderBusy && (
            <span className="visually-hidden"> (sin stock disponible)</span>
          )}
        </button>
      </footer>
    </article>
  );
}

interface FavoriteCardProps {
  product: Product;
  cartQty: number;
  adding: boolean;
  addingBlocked: boolean;
  onAdd: (product: Product) => void;
  onRemove: (product: Product) => void;
}

function FavoriteCard({
  product,
  cartQty,
  adding,
  addingBlocked,
  onAdd,
  onRemove,
}: FavoriteCardProps) {
  const flag = productFlags(product)[0];
  const outOfStock = product.stock <= 0;
  const allInCart = !outOfStock && cartQty >= product.stock;
  const addDisabled = outOfStock || allInCart || adding || addingBlocked;
  const addLabel = outOfStock
    ? 'Agotado'
    : allInCart
      ? 'Todo en carrito'
      : adding
        ? 'Agregando…'
        : 'Al carrito';

  return (
    <article className="bonsai-account-fav">
      <Link
        to={`/producto/${product.slug}`}
        className="bonsai-account-fav-media"
        tabIndex={-1}
        aria-hidden="true"
      >
        <img
          src={productImage(product)}
          alt=""
          width={320}
          height={200}
          loading="lazy"
        />
        {flag && <span className="bonsai-account-fav-flag">{flag}</span>}
      </Link>
      <div className="bonsai-account-fav-body">
        <div className="bonsai-account-fav-head">
          <h3 className="bonsai-account-fav-title">
            <Link to={`/producto/${product.slug}`}>{product.name}</Link>
          </h3>
          <button
            type="button"
            className="bonsai-account-fav-remove"
            aria-label={`Quitar ${product.name} de favoritos`}
            title="Quitar de favoritos"
            onClick={() => onRemove(product)}
          >
            <span className="icon icon-heart" aria-hidden="true" />
          </button>
        </div>
        <p className="bonsai-account-fav-meta">
          {product.species} · {difficultyLabel(product.difficulty)} · {product.heightCm} cm
        </p>
        <div className="bonsai-account-fav-foot">
          <p className="bonsai-account-fav-price">{formatUsd(product.priceCents)}</p>
          <button
            type="button"
            className="bonsai-account-btn is-primary is-small"
            onClick={() => onAdd(product)}
            disabled={addDisabled}
            aria-busy={adding}
            aria-label={`${addLabel}: ${product.name}`}
          >
            <span className="icon icon-buy-home" aria-hidden="true" />
            {addLabel}
          </button>
        </div>
      </div>
    </article>
  );
}

export function AccountPage() {
  const { settings, db, status, products, articles, content } = useStore();
  const { user, logout } = useAuth();
  const {
    favorites,
    favoriteIds,
    loading: favoritesLoading,
    toggle,
  } = useFavorites();
  const { items: cartItems, count: cartCount, add: addToCart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [ordersReloadKey, setOrdersReloadKey] = useState(0);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('todos');
  const [orderQuery, setOrderQuery] = useState('');
  const [motionPaused, setMotionPaused] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [addingFavoriteId, setAddingFavoriteId] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<{ code: string; ok: boolean } | null>(
    null,
  );
  const copyTimer = useRef<number | null>(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    document.title = `Mi cuenta — ${settings.name}`;
  }, [settings.name]);

  useEffect(() => {
    if (status !== 'ready' || !db || !userId) return undefined;
    let cancelled = false;
    setOrdersLoading(true);
    setOrdersError(null);
    ordersRepository
      .listByOwner(db, userId)
      .then((loaded) => {
        if (cancelled) return;
        setOrders(loaded);
        setOrdersLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setOrders([]);
        setOrdersError(commerceErrorMessage(error, 'No pudimos cargar tus pedidos.'));
        setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [db, status, userId, ordersReloadKey]);

  useEffect(() => {
    if (status !== 'ready' || !db) return undefined;
    let cancelled = false;
    couponsRepository
      .listActive(db)
      .then((loaded) => {
        if (!cancelled) setCoupons(loaded);
      })
      .catch(() => {
        if (!cancelled) setCoupons([]);
      });
    return () => {
      cancelled = true;
    };
  }, [db, status]);

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const cartQtyByProductId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cartItems) {
      map.set(item.productId, (map.get(item.productId) ?? 0) + item.qty);
    }
    return map;
  }, [cartItems]);

  const favoriteProducts = useMemo(
    () =>
      favorites
        .map((favorite) => productById.get(favorite.productId))
        .filter((product): product is Product => product !== undefined),
    [favorites, productById],
  );

  const orderCounts = useMemo<Record<OrderFilter, number>>(() => {
    const counts: Record<OrderFilter, number> = {
      todos: orders.length,
      'en-curso': 0,
      entregados: 0,
      cancelados: 0,
    };
    for (const order of orders) {
      if (order.status === 'entregado') counts.entregados += 1;
      else if (order.status === 'cancelado') counts.cancelados += 1;
      else counts['en-curso'] += 1;
    }
    return counts;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const query = orderQuery.trim().toLocaleLowerCase('es');
    return orders.filter((order) => {
      if (!matchesOrderFilter(order.status, orderFilter)) return false;
      if (!query) return true;
      const haystack = [
        order.id,
        ORDER_STATUS_LABELS[order.status],
        order.couponCode ?? '',
        ...order.items.map((item) => item.name),
      ]
        .join(' ')
        .toLocaleLowerCase('es');
      return haystack.includes(query);
    });
  }, [orders, orderFilter, orderQuery]);

  // ProtectedRoute garantiza user en esta página.
  if (!user) return null;

  const paidOrders = orders.filter((order) => order.status !== 'cancelado');
  const totalSpentCents = paidOrders.reduce((total, order) => total + order.totalCents, 0);
  const level = gardenerLevel(orderCounts.entregados);
  const activeOrders = orderCounts['en-curso'];
  const uniqueFavoriteSpecies = new Set(
    favoriteProducts.map((product) => product.species.toLocaleLowerCase('es')),
  ).size;

  const ownedProducts: Product[] = [];
  const ownedIds = new Set<string>();
  for (const order of orders) {
    if (order.status === 'cancelado') continue;
    for (const item of order.items) {
      if (ownedIds.has(item.productId)) continue;
      const product = productById.get(item.productId);
      if (product) {
        ownedIds.add(product.id);
        ownedProducts.push(product);
      }
    }
  }
  const gardenMap = new Map<string, Product>();
  for (const product of ownedProducts) gardenMap.set(product.id, product);
  for (const product of favoriteProducts) gardenMap.set(product.id, product);
  const gardenProducts = Array.from(gardenMap.values());

  const guides = articles.slice(0, 3);
  const addressOrder = orders.find((order) => order.status !== 'cancelado') ?? orders[0];
  const address = addressOrder?.shippingAddress;
  const addressLines = address
    ? [address.street, [address.city, address.postalCode].filter(Boolean).join(' '), address.country]
        .map((line) => line?.trim())
        .filter((line): line is string => Boolean(line))
    : [];

  const contactEmail = content?.contact?.email ?? 'hola@bonsaiyraiz.demo';
  const contactPhone = content?.contact?.phone ?? '+1 (555) 010-2026';
  const contactPhoneHref = `tel:${contactPhone.replace(/[^+\d]/g, '')}`;
  const supportHref = `mailto:${contactEmail}?subject=${encodeURIComponent('Asesoría para mi bonsái')}`;

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/');
    } catch (error) {
      toast.error(commerceErrorMessage(error, 'No se pudo cerrar la sesión.'));
    } finally {
      setLoggingOut(false);
    }
  };

  const handleReorder = async (order: OrderRecord) => {
    if (reorderingId) return;
    setReorderingId(order.id);
    const pendingQty = new Map(cartQtyByProductId);
    let addedUnits = 0;
    let skipped = 0;
    try {
      for (const item of order.items) {
        const product = productById.get(item.productId);
        if (!product) {
          skipped += 1;
          continue;
        }
        const inCart = pendingQty.get(product.id) ?? 0;
        const available = Math.max(0, product.stock - inCart);
        const qty = Math.min(item.qty, available);
        if (qty <= 0) {
          skipped += 1;
          continue;
        }
        try {
          await addToCart(product.id, qty);
          pendingQty.set(product.id, inCart + qty);
          addedUnits += qty;
        } catch {
          skipped += 1;
        }
      }
      if (addedUnits === 0) {
        toast.error(
          'No pudimos agregar productos de este pedido: no hay stock disponible o ya están todos en tu carrito.',
        );
      } else if (skipped > 0) {
        toast.info(
          `Agregamos ${addedUnits} ${addedUnits === 1 ? 'planta' : 'plantas'} del pedido ${order.id} al carrito. Algunos artículos no tenían stock suficiente.`,
        );
      } else {
        toast.success(
          `Agregamos ${addedUnits} ${addedUnits === 1 ? 'planta' : 'plantas'} del pedido ${order.id} al carrito.`,
        );
      }
    } finally {
      setReorderingId(null);
    }
  };

  const handleAddFavorite = async (product: Product) => {
    setAddingFavoriteId(product.id);
    try {
      await addToCart(product.id, 1);
      toast.success(`${product.name} se agregó a tu carrito.`);
    } catch {
      // CartProvider ya informa el error mediante toast.
    } finally {
      setAddingFavoriteId(null);
    }
  };

  const handleRemoveFavorite = async (product: Product) => {
    try {
      const stillFavorite = await toggle(product.id);
      if (!stillFavorite) {
        toast.info(`${product.name} salió de tus favoritos.`);
      }
    } catch {
      // FavoritesProvider ya informa el error mediante toast.
    }
  };

  const handleCopyCoupon = async (code: string) => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        ok = true;
      }
    } catch {
      ok = false;
    }
    setCopyFeedback({ code, ok });
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyFeedback(null), 3200);
  };

  const heroText = heroMessage(
    activeOrders,
    orderCounts.entregados,
    orders.length,
    favoriteProducts.length,
  );

  return (
    <section className="flat-section bonsai-account-page">
      <div className="container">
        <header
          className={`bonsai-account-hero${motionPaused ? ' is-motion-paused' : ''}`}
        >
          <div className="bonsai-account-hero-media" aria-hidden="true">
            <img
              src="/images/bonsai/bosque-zelkova.jpg"
              alt=""
              width={1200}
              height={800}
            />
          </div>
          <span className="bonsai-account-hero-blob is-one" aria-hidden="true" />
          <span className="bonsai-account-hero-blob is-two" aria-hidden="true" />
          <span className="bonsai-account-hero-blob is-three" aria-hidden="true" />

          <div className="bonsai-account-hero-content">
            <div className="bonsai-account-hero-top">
              <span className="bonsai-account-hero-eyebrow">
                <span className="icon icon-star" aria-hidden="true" />
                Tu rincón bonsái
              </span>
              <div className="bonsai-account-hero-controls">
                <button
                  type="button"
                  className="bonsai-account-hero-control"
                  onClick={() => setMotionPaused((current) => !current)}
                >
                  {motionPaused ? 'Reanudar animación' : 'Pausar animación'}
                </button>
                <button
                  type="button"
                  className="bonsai-account-hero-control"
                  onClick={() => void handleLogout()}
                  disabled={loggingOut}
                >
                  <span className="icon icon-sign-out" aria-hidden="true" />
                  {loggingOut ? 'Cerrando…' : 'Cerrar sesión'}
                </button>
              </div>
            </div>

            <div className="bonsai-account-hero-main">
              <div className="bonsai-account-avatar" aria-hidden="true">
                {initialsOf(user.name)}
              </div>
              <div className="bonsai-account-hero-copy">
                <h1 className="bonsai-account-hero-title">
                  Hola, <span>{firstNameOf(user.name)}</span>
                </h1>
                <p className="bonsai-account-hero-lead">{heroText}</p>
                <p className="bonsai-account-hero-meta">
                  <span>{user.email}</span>
                  <span aria-hidden="true">·</span>
                  <span>{roleLabelOf(user.role)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Miembro desde {formatDate(user.createdAt)}</span>
                </p>
              </div>
            </div>

            <div className="bonsai-account-hero-actions">
              <Link to="/catalogo" className="bonsai-account-btn is-hero-primary">
                Explorar catálogo
                <span className="icon icon-arrow-right2" aria-hidden="true" />
              </Link>
              <Link to="/carrito" className="bonsai-account-btn is-hero-ghost">
                Mi carrito
                {cartCount > 0 && (
                  <span className="bonsai-account-hero-count">
                    {cartCount}
                    <span className="visually-hidden">
                      {' '}
                      {cartCount === 1 ? 'unidad' : 'unidades'}
                    </span>
                  </span>
                )}
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="bonsai-account-btn is-hero-ghost">
                  Panel de administración
                </Link>
              )}
            </div>
          </div>

          <div className="bonsai-account-hero-chips" aria-hidden="true">
            <span className="bonsai-account-hero-chip">
              <span className="icon icon-guarantee" />
              Envío protegido
            </span>
            <span className="bonsai-account-hero-chip">
              <span className="icon icon-support" />
              Asesoría experta
            </span>
          </div>
        </header>

        <ul className="bonsai-account-stats" aria-label="Resumen de tu cuenta">
          <li>
            <article className="bonsai-account-stat">
              <div className="bonsai-account-stat-top">
                <span className="bonsai-account-stat-icon is-red" aria-hidden="true">
                  <span className="icon icon-package" />
                </span>
                <p className="bonsai-account-stat-label">Pedidos</p>
              </div>
              <p className="bonsai-account-stat-value">
                {ordersLoading ? '—' : orders.length}
              </p>
              <p className="bonsai-account-stat-hint">
                {ordersLoading
                  ? 'Cargando…'
                  : activeOrders > 0
                    ? `${activeOrders} en curso`
                    : orders.length > 0
                      ? 'Sin pedidos en curso'
                      : 'Haz tu primer pedido'}
              </p>
            </article>
          </li>
          <li>
            <article className="bonsai-account-stat">
              <div className="bonsai-account-stat-top">
                <span className="bonsai-account-stat-icon is-green" aria-hidden="true">
                  <span className="icon icon-heart" />
                </span>
                <p className="bonsai-account-stat-label">Favoritos</p>
              </div>
              <p className="bonsai-account-stat-value">
                {favoritesLoading ? '—' : favoriteProducts.length}
              </p>
              <p className="bonsai-account-stat-hint">
                {favoritesLoading
                  ? 'Cargando…'
                  : favoriteProducts.length > 0
                    ? `${uniqueFavoriteSpecies} ${uniqueFavoriteSpecies === 1 ? 'especie distinta' : 'especies distintas'}`
                    : 'Guarda plantas con el corazón'}
              </p>
            </article>
          </li>
          <li>
            <article className="bonsai-account-stat">
              <div className="bonsai-account-stat-top">
                <span className="bonsai-account-stat-icon is-amber" aria-hidden="true">
                  <span className="icon icon-sale-home" />
                </span>
                <p className="bonsai-account-stat-label">Inversión verde</p>
              </div>
              <p className="bonsai-account-stat-value is-money">
                {ordersLoading ? '—' : formatUsd(totalSpentCents)}
              </p>
              <p className="bonsai-account-stat-hint">
                {ordersLoading
                  ? 'Cargando…'
                  : paidOrders.length > 0
                    ? `En ${paidOrders.length} ${paidOrders.length === 1 ? 'pedido' : 'pedidos'}`
                    : 'Aún sin compras'}
              </p>
            </article>
          </li>
          <li>
            <article className="bonsai-account-stat">
              <div className="bonsai-account-stat-top">
                <span className="bonsai-account-stat-icon is-navy" aria-hidden="true">
                  <span className="icon icon-star" />
                </span>
                <p className="bonsai-account-stat-label">Nivel de cultivo</p>
              </div>
              <p className="bonsai-account-stat-value is-level">{level.name}</p>
              <progress
                className="bonsai-account-meter"
                value={level.progress}
                max={100}
                aria-label={`Nivel de cultivo: ${level.name}`}
                aria-valuetext={`${level.name}, ${level.progress}% hacia el siguiente nivel`}
              />
              <p className="bonsai-account-stat-hint">{level.hint}</p>
            </article>
          </li>
        </ul>

        <div className="bonsai-account-layout">
          <div className="bonsai-account-main">
            <section
              className="bonsai-account-panel"
              aria-labelledby="account-orders-title"
            >
              <header className="bonsai-account-panel-head">
                <div>
                  <p className="bonsai-account-eyebrow">Historial de compras</p>
                  <h2 id="account-orders-title" className="bonsai-account-panel-title">
                    Mis pedidos
                  </h2>
                  <p className="bonsai-account-panel-sub">
                    Sigue el avance de cada envío y vuelve a pedir tus plantas favoritas.
                  </p>
                </div>
                <span
                  className="bonsai-account-count"
                  aria-label={`${orders.length} ${orders.length === 1 ? 'pedido' : 'pedidos'}`}
                >
                  {orders.length}
                </span>
              </header>

              {ordersLoading && (
                <div className="bonsai-account-loading" role="status" aria-live="polite">
                  <span className="bonsai-account-spinner" aria-hidden="true" />
                  <p>Cargando tus pedidos…</p>
                </div>
              )}

              {!ordersLoading && ordersError && (
                <div className="bonsai-account-alert" role="alert">
                  <p>{ordersError}</p>
                  <button
                    type="button"
                    className="bonsai-account-btn is-secondary is-small"
                    onClick={() => setOrdersReloadKey((key) => key + 1)}
                  >
                    Reintentar
                  </button>
                </div>
              )}

              {!ordersLoading && !ordersError && orders.length === 0 && (
                <div className="bonsai-account-empty">
                  <span className="bonsai-account-empty-icon" aria-hidden="true">
                    <span className="icon icon-package" />
                  </span>
                  <h3>Todavía no tienes pedidos</h3>
                  <p>
                    Cuando confirmes una compra en el checkout, aparecerá aquí con su estado
                    y entrega estimada.
                  </p>
                  <Link to="/catalogo" className="bonsai-account-btn is-primary">
                    Explorar catálogo
                  </Link>
                </div>
              )}

              {!ordersLoading && !ordersError && orders.length > 0 && (
                <>
                  <div className="bonsai-account-toolbar">
                    <div
                      className="bonsai-account-filters"
                      role="group"
                      aria-label="Filtrar pedidos por estado"
                    >
                      {ORDER_FILTERS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="bonsai-account-filter"
                          aria-pressed={orderFilter === item.id}
                          onClick={() => setOrderFilter(item.id)}
                        >
                          {item.label}
                          <span className="bonsai-account-filter-count">
                            {orderCounts[item.id]}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="bonsai-account-search">
                      <label htmlFor="account-orders-search" className="visually-hidden">
                        Buscar en mis pedidos
                      </label>
                      <span className="icon icon-search" aria-hidden="true" />
                      <input
                        id="account-orders-search"
                        type="search"
                        placeholder="Buscar pedido o planta…"
                        value={orderQuery}
                        autoComplete="off"
                        onChange={(event) => setOrderQuery(event.target.value)}
                      />
                    </div>
                  </div>

                  {visibleOrders.length === 0 ? (
                    <div className="bonsai-account-empty is-compact" role="status">
                      <span
                        className="bonsai-account-empty-icon is-muted"
                        aria-hidden="true"
                      >
                        <span className="icon icon-search" />
                      </span>
                      <h3>Sin resultados</h3>
                      <p>
                        No encontramos pedidos que coincidan con tu búsqueda o filtro actual.
                      </p>
                      <button
                        type="button"
                        className="bonsai-account-btn is-secondary"
                        onClick={() => {
                          setOrderFilter('todos');
                          setOrderQuery('');
                        }}
                      >
                        Limpiar filtros
                      </button>
                    </div>
                  ) : (
                    <ul className="bonsai-account-orders">
                      {visibleOrders.map((order) => (
                        <li key={order.id}>
                          <OrderCard
                            order={order}
                            productById={productById}
                            cartQtyByProductId={cartQtyByProductId}
                            reorderBusy={reorderingId === order.id}
                            reorderBlocked={
                              reorderingId !== null && reorderingId !== order.id
                            }
                            onReorder={(target) => void handleReorder(target)}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </section>

            <section
              className="bonsai-account-panel"
              aria-labelledby="account-favorites-title"
            >
              <header className="bonsai-account-panel-head">
                <div>
                  <p className="bonsai-account-eyebrow">Tu lista de deseos</p>
                  <h2 id="account-favorites-title" className="bonsai-account-panel-title">
                    Mis favoritos
                  </h2>
                  <p className="bonsai-account-panel-sub">
                    Las plantas que guardaste, listas para volver cuando quieras.
                  </p>
                </div>
                <span
                  className="bonsai-account-count"
                  aria-label={`${favoriteProducts.length} ${favoriteProducts.length === 1 ? 'favorito' : 'favoritos'}`}
                >
                  {favoriteProducts.length}
                </span>
              </header>

              {favoritesLoading && (
                <div className="bonsai-account-loading" role="status" aria-live="polite">
                  <span className="bonsai-account-spinner" aria-hidden="true" />
                  <p>Cargando tus favoritos…</p>
                </div>
              )}

              {!favoritesLoading && favoriteProducts.length === 0 && (
                <div className="bonsai-account-empty is-green">
                  <span
                    className="bonsai-account-empty-icon is-green"
                    aria-hidden="true"
                  >
                    <span className="icon icon-heart" />
                  </span>
                  <h3>Tu jardín de deseos está esperando</h3>
                  <p>
                    Marca el corazón en cualquier bonsái del catálogo y lo guardaremos aquí
                    para cuando quieras volver.
                  </p>
                  <Link to="/catalogo" className="bonsai-account-btn is-primary">
                    Descubrir plantas
                  </Link>
                </div>
              )}

              {!favoritesLoading && favoriteProducts.length > 0 && (
                <ul className="bonsai-account-favorites">
                  {favoriteProducts.map((product) => {
                    const adding = addingFavoriteId === product.id;
                    return (
                      <li key={product.id}>
                        <FavoriteCard
                          product={product}
                          cartQty={cartQtyByProductId.get(product.id) ?? 0}
                          adding={adding}
                          addingBlocked={
                            addingFavoriteId !== null &&
                            addingFavoriteId !== product.id
                          }
                          onAdd={(target) => void handleAddFavorite(target)}
                          onRemove={(target) => void handleRemoveFavorite(target)}
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <aside className="bonsai-account-aside" aria-label="Información de tu cuenta">
            <section
              className="bonsai-account-aside-card bonsai-account-profile"
              aria-labelledby="account-profile-title"
            >
              <div className="bonsai-account-profile-head">
                <div className="bonsai-account-profile-avatar" aria-hidden="true">
                  {initialsOf(user.name)}
                </div>
                <div className="bonsai-account-profile-copy">
                  <p className="bonsai-account-eyebrow">Tu perfil</p>
                  <h2 id="account-profile-title" className="bonsai-account-aside-title">
                    {user.name}
                  </h2>
                </div>
              </div>

              <dl className="bonsai-account-profile-list">
                <div>
                  <dt>Correo</dt>
                  <dd>{user.email}</dd>
                </div>
                <div>
                  <dt>Miembro desde</dt>
                  <dd>{formatDate(user.createdAt)}</dd>
                </div>
                <div>
                  <dt>Tipo de cuenta</dt>
                  <dd>{roleLabelOf(user.role)}</dd>
                </div>
              </dl>

              {address && addressLines.length > 0 && (
                <div className="bonsai-account-address">
                  <p className="bonsai-account-address-title">
                    <span className="icon icon-location" aria-hidden="true" />
                    Última dirección de entrega
                  </p>
                  <address className="bonsai-account-address-body">
                    {address.name && (
                      <span className="bonsai-account-address-name">{address.name}</span>
                    )}
                    {addressLines.map((line, index) => (
                      <span key={`${line}-${index}`}>{line}</span>
                    ))}
                    {address.phone && <span>{address.phone}</span>}
                  </address>
                </div>
              )}

              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="bonsai-account-btn is-secondary bonsai-account-aside-action"
                >
                  Panel de administración
                  <span className="icon icon-arrow-right2" aria-hidden="true" />
                </Link>
              )}
            </section>

            <section
              className="bonsai-account-aside-card bonsai-account-benefits"
              aria-labelledby="account-benefits-title"
            >
              <p className="bonsai-account-eyebrow">Beneficios</p>
              <h2 id="account-benefits-title" className="bonsai-account-aside-title">
                Ventajas de tu cuenta
              </h2>

              {coupons.length > 0 && (
                <div className="bonsai-account-coupons">
                  {coupons.map((coupon) => {
                    const feedback = copyFeedback?.code === coupon.code ? copyFeedback : null;
                    const copiedOk = feedback?.ok === true;
                    return (
                      <div key={coupon.code} className="bonsai-account-coupon">
                        <div className="bonsai-account-coupon-top">
                          <span className="bonsai-account-coupon-label">
                            <span className="icon icon-sale-home" aria-hidden="true" />
                            Cupón activo
                          </span>
                          <span className="bonsai-account-coupon-discount">
                            {coupon.value}% off
                          </span>
                        </div>
                        <p className="bonsai-account-coupon-code">{coupon.code}</p>
                        <p className="bonsai-account-coupon-desc">
                          {coupon.type === 'percent'
                            ? `${coupon.value}% de descuento en tu próxima compra.`
                            : 'Beneficio activo para tu próxima compra.'}{' '}
                          Aplícalo en el checkout.
                        </p>
                        <div className="bonsai-account-coupon-actions">
                          <button
                            type="button"
                            className="bonsai-account-btn is-secondary is-small"
                            onClick={() => void handleCopyCoupon(coupon.code)}
                          >
                            <span
                              className={`icon ${copiedOk ? 'icon-tick' : 'icon-file-text'}`}
                              aria-hidden="true"
                            />
                            {copiedOk ? 'Código copiado' : 'Copiar código'}
                          </button>
                        </div>
                        <p
                          className={`bonsai-account-coupon-feedback${feedback && !feedback.ok ? ' is-error' : ''}`}
                          role="status"
                          aria-live="polite"
                        >
                          {feedback
                            ? feedback.ok
                              ? `Código ${coupon.code} copiado al portapapeles.`
                              : 'No se pudo copiar automáticamente. Selecciona el código y cópialo.'
                            : ''}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              <ul className="bonsai-account-perks">
                <li className="bonsai-account-perk">
                  <span className="bonsai-account-perk-icon" aria-hidden="true">
                    <span className="icon icon-guarantee" />
                  </span>
                  <div>
                    <strong>Envío protegido</strong>
                    <span>
                      Cada bonsái viaja sujeto en su maceta y con embalaje pensado para
                      llegar sano.
                    </span>
                  </div>
                </li>
                <li className="bonsai-account-perk">
                  <span className="bonsai-account-perk-icon" aria-hidden="true">
                    <span className="icon icon-package" />
                  </span>
                  <div>
                    <strong>Guía de cuidados incluida</strong>
                    <span>Consejos de riego, poda y trasplante en cada pedido.</span>
                  </div>
                </li>
                <li className="bonsai-account-perk">
                  <span className="bonsai-account-perk-icon" aria-hidden="true">
                    <span className="icon icon-support" />
                  </span>
                  <div>
                    <strong>Asesoría de cultivadores</strong>
                    <span>Te ayudamos a elegir según tu luz, clima y tiempo disponible.</span>
                  </div>
                </li>
              </ul>
            </section>

            <section
              className="bonsai-account-support"
              aria-labelledby="account-support-title"
            >
              <span className="bonsai-account-support-icon" aria-hidden="true">
                <span className="icon icon-support" />
              </span>
              <p className="bonsai-account-support-eyebrow">Asesoría experta</p>
              <h2 id="account-support-title" className="bonsai-account-support-title">
                ¿Dudas con tu bonsái?
              </h2>
              <p className="bonsai-account-support-text">
                Cuéntanos qué especie tienes y te ayudamos con luz, riego y poda.
              </p>
              <div className="bonsai-account-support-links">
                <a href={supportHref} className="bonsai-account-support-link">
                  <span className="icon icon-mail" aria-hidden="true" />
                  {contactEmail}
                </a>
                <a href={contactPhoneHref} className="bonsai-account-support-link">
                  <span className="icon icon-phone2" aria-hidden="true" />
                  {contactPhone}
                </a>
              </div>
            </section>
          </aside>
        </div>

        {gardenProducts.length > 0 && (
          <section className="bonsai-account-section" aria-labelledby="account-care-title">
            <div className="bonsai-account-section-head">
              <div>
                <p className="bonsai-account-eyebrow">Cuidados</p>
                <h2 id="account-care-title" className="bonsai-account-section-title">
                  El cuidado de tus plantas
                </h2>
                <p className="bonsai-account-section-lead">
                  Consejos rápidos según las especies que ya tienes en casa o guardaste en
                  favoritos.
                </p>
              </div>
            </div>
            <ul className="bonsai-account-care-grid">
              {gardenProducts.map((product) => (
                <li key={product.id}>
                  <article className="bonsai-account-care-card">
                    <div className="bonsai-account-care-head">
                      <img
                        src={productImage(product)}
                        alt=""
                        width={56}
                        height={56}
                        loading="lazy"
                      />
                      <div>
                        <h3 className="bonsai-account-care-name">
                          <Link to={`/producto/${product.slug}`}>{product.name}</Link>
                        </h3>
                        <p className="bonsai-account-care-species">{product.species}</p>
                      </div>
                    </div>
                    <p className="bonsai-account-care-text">
                      {product.care ??
                        'Consulta la ficha de la planta para conocer sus cuidados básicos.'}
                    </p>
                    <div className="bonsai-account-care-tags">
                      <span className="bonsai-account-tag is-difficulty">
                        {difficultyLabel(product.difficulty)}
                      </span>
                      {ownedIds.has(product.id) && (
                        <span className="bonsai-account-tag is-owned">En casa</span>
                      )}
                      {favoriteIds.has(product.id) && (
                        <span className="bonsai-account-tag is-wish">En favoritos</span>
                      )}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        )}

        {guides.length > 0 && (
          <section className="bonsai-account-section" aria-labelledby="account-guides-title">
            <div className="bonsai-account-section-head">
              <div>
                <p className="bonsai-account-eyebrow">Aprende</p>
                <h2 id="account-guides-title" className="bonsai-account-section-title">
                  Guías para tu jardín
                </h2>
                <p className="bonsai-account-section-lead">
                  Consejos de cultivadores para regar, podar y trasplantar con confianza.
                </p>
              </div>
              <Link to="/guias" className="bonsai-account-btn is-secondary">
                Ver todas las guías
              </Link>
            </div>
            <ul className="bonsai-account-guides">
              {guides.map((article) => (
                <li key={article.id}>
                  <article className="bonsai-account-guide">
                    <Link
                      to={`/guias/${article.slug}`}
                      className="bonsai-account-guide-media"
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      <img
                        src={article.image}
                        alt=""
                        width={480}
                        height={270}
                        loading="lazy"
                      />
                    </Link>
                    <div className="bonsai-account-guide-body">
                      <p className="bonsai-account-guide-meta">
                        <span>{article.category}</span>
                        {article.readTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{article.readTime} de lectura</span>
                          </>
                        )}
                      </p>
                      <h3 className="bonsai-account-guide-title">
                        <Link to={`/guias/${article.slug}`}>{article.title}</Link>
                      </h3>
                      <p className="bonsai-account-guide-excerpt">{article.excerpt}</p>
                      <span className="bonsai-account-guide-link" aria-hidden="true">
                        Leer guía
                        <span className="icon icon-arrow-right2" />
                      </span>
                    </div>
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
