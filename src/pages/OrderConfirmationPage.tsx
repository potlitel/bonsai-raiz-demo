import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getShippingMethod } from '../checkout/shipping';
import { ordersRepository } from '../db/ordersRepository';
import { formatDate, formatUsd } from '../lib/format';
import { usePageMeta } from '../seo/usePageMeta';
import type { OrderRecord } from '../types';
import { useAuth } from '../state/AuthContext';
import { useStore } from '../state/StoreContext';

function orderSummaryLines(order: OrderRecord): string {
  const lines = [
    `Pedido ${order.id} — ${order.status}`,
    ...order.items.map(
      (item) => `${item.qty} × ${item.name} (${formatUsd(item.priceCents)} c/u)`,
    ),
    `Subtotal: ${formatUsd(order.subtotalCents)}`,
  ];
  if (order.discountCents > 0) {
    lines.push(`Descuento (${order.couponCode}): −${formatUsd(order.discountCents)}`);
  }
  lines.push(`Envío: ${formatUsd(order.shippingCents)}`);
  lines.push(`Total: ${formatUsd(order.totalCents)}`);
  return lines.join('\n');
}

export function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const { db, status } = useStore();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loaded, setLoaded] = useState(false);

  usePageMeta({
    title: id ? `Pedido ${id}` : 'Pedido',
    description:
      'Confirmación de pedido simulado en la demo local de Bonsái & Raíz. Tus datos quedan guardados en este navegador.',
    path: `/pedido/${id ?? ''}`,
  });

  useEffect(() => {
    if (status !== 'ready' || !db || !id) return undefined;
    let cancelled = false;
    setLoaded(false);
    ordersRepository
      .getById(db, id)
      .then((found) => {
        if (cancelled) return;
        setOrder(found ?? null);
        setLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setOrder(null);
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [db, id, status]);

  if (!loaded) {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando pedido…</p>
          </div>
        </div>
      </section>
    );
  }

  const canView =
    order !== null &&
    user !== null &&
    (order.ownerId === `u:${user.id}` || user.role === 'admin');

  if (!order || !canView) {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-notice" role="status">
            <h1 className="h4 fw-7">Pedido no encontrado</h1>
            <p className="mt-12 text-variant-1">
              Este pedido no existe o no tienes acceso a él.
            </p>
            <Link to="/cuenta" className="tf-btn primary mt-20">
              Ir a mi cuenta
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const summary = orderSummaryLines(order);
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(summary)}`;
  const mailHref = `mailto:?subject=${encodeURIComponent(`Pedido ${order.id}`)}&body=${encodeURIComponent(summary)}`;
  const shipping = getShippingMethod(order.shippingMethod);
  const address = order.shippingAddress;

  return (
    <section className="flat-section bonsai-order-page">
      <div className="container">
        <div className="text-center bonsai-order-header">
          <div className="text-subtitle text-primary">Pedido confirmado</div>
          <h1 className="mt-4">Pedido {order.id}</h1>
          <p className="mt-12">
            Estado: <span className="bonsai-status-badge">{order.status}</span>
          </p>
          <p className="mt-8 text-variant-1">{formatDate(order.createdAt)}</p>
        </div>

        <div className="bonsai-order-layout">
          <div className="bonsai-order-items flat-account bg-surface">
            <h2 className="title">Ítems</h2>
            <ul className="bonsai-order-items-list">
              {order.items.map((item) => (
                <li key={item.productId} className="bonsai-order-item">
                  <img
                    src={item.image}
                    alt={item.name}
                    width={72}
                    height={72}
                    loading="lazy"
                  />
                  <div className="bonsai-order-item-info">
                    <Link to={`/producto/${item.slug}`}>{item.name}</Link>
                    <span className="text-variant-1 caption-1">
                      {item.qty} × {formatUsd(item.priceCents)}
                    </span>
                  </div>
                  <strong>{formatUsd(item.priceCents * item.qty)}</strong>
                </li>
              ))}
            </ul>
          </div>

          <aside className="bonsai-cart-summary" aria-label="Resumen del pedido">
            <h2 className="title bonsai-cart-summary-title">Resumen</h2>
            <div className="bonsai-cart-summary-row">
              <span>Subtotal</span>
              <strong>{formatUsd(order.subtotalCents)}</strong>
            </div>
            {order.discountCents > 0 && (
              <div className="bonsai-cart-summary-row">
                <span>Descuento ({order.couponCode})</span>
                <strong>−{formatUsd(order.discountCents)}</strong>
              </div>
            )}
            <div className="bonsai-cart-summary-row">
              <span>Envío{shipping ? ` (${shipping.label})` : ''}</span>
              <strong>{formatUsd(order.shippingCents)}</strong>
            </div>
            <div className="bonsai-cart-summary-total">
              <span>Total</span>
              <strong>{formatUsd(order.totalCents)}</strong>
            </div>
            <p className="bonsai-cart-summary-note">Pago simulado · Método: {order.paymentMethod}</p>
            <div className="bonsai-order-share">
              <a
                className="tf-btn primary"
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
              >
                Enviar por WhatsApp
              </a>
              <a className="tf-btn secondary" href={mailHref}>
                Enviar por email
              </a>
            </div>
          </aside>
        </div>

        <div className="flat-account bg-surface bonsai-order-address">
          <h2 className="title">Dirección de envío</h2>
          <p className="mt-12">
            {address.name}
            <br />
            {address.street}, {address.city} {address.postalCode}
            <br />
            {address.country}
            <br />
            <span className="text-variant-1">
              {address.email} · {address.phone}
            </span>
          </p>
        </div>

        <p className="text-center mt-28">
          <Link to="/cuenta" className="bonsai-inline-link">
            Ver todos mis pedidos
          </Link>
        </p>
      </div>
    </section>
  );
}
