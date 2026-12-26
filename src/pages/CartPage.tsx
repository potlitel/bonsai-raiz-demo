import { Link } from 'react-router';
import { QuantityControl } from '../components/QuantityControl';
import { formatUsd } from '../lib/format';
import { DEFAULT_PRODUCT_IMAGE, productImage } from '../lib/product';
import { usePageMeta } from '../seo/usePageMeta';
import { useCart, type CartItem } from '../state/CartContext';

export function CartPage() {
  const { items, count, subtotalCents, unavailableCount, loading, error, setQty, remove } =
    useCart();

  usePageMeta({
    title: 'Carrito',
    description:
      'Revisá los bonsáis de tu carrito y sus cantidades antes de continuar. Tus productos se guardan en este navegador.',
    path: '/carrito',
  });

  const handleRemove = (item: CartItem) => {
    void remove(item.productId).catch(() => {
      // CartProvider ya informa el error mediante toast.
    });
  };

  const handleSetQty = (item: CartItem, qty: number) => setQty(item.productId, qty);

  const adjustToStock = async (item: CartItem) => {
    try {
      if (item.product && item.product.stock > 0) {
        await setQty(item.productId, item.product.stock);
      } else {
        await remove(item.productId);
      }
    } catch {
      // CartProvider ya informa el error mediante toast.
    }
  };

  return (
    <section className="flat-section bonsai-cart-page">
      <div className="container">
        <div className="text-center bonsai-cart-header">
          <div className="text-subtitle text-primary">Compra</div>
          <h1 className="mt-4">Tu carrito</h1>
          <p className="mt-12 text-variant-1">
            Revisá las cantidades antes de continuar. Tus productos quedan guardados en este
            navegador.
          </p>
        </div>

        {loading && (
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando carrito…</p>
          </div>
        )}

        {!loading && error && (
          <div className="bonsai-notice" role="alert">
            <h2 className="h5 fw-7">No se pudo cargar el carrito</h2>
            <p className="mt-12 text-variant-1">{error}</p>
            <Link to="/catalogo" className="tf-btn primary mt-20">
              Volver al catálogo
            </Link>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="bonsai-notice bonsai-cart-empty" role="status">
            <div className="bonsai-catalog-empty-icon" aria-hidden="true">
              <span className="icon icon-buy-home" />
            </div>
            <h2 className="h5 fw-7">Tu carrito está vacío</h2>
            <p className="mt-12 text-variant-1">
              Agregá un bonsái desde el catálogo o su ficha para verlo acá.
            </p>
            <Link to="/catalogo" className="tf-btn primary mt-20">
              Explorar catálogo
            </Link>
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="bonsai-cart-layout">
            <div className="bonsai-cart-list">
              {items.map((item) => {
                const available = item.available;
                const product = available ? item.product : null;
                const name = product?.name ?? 'No disponible';
                const missing = !available;
                const outOfStock = Boolean(product && product.stock <= 0);
                const exceedsStock = Boolean(product && item.qty > product.stock);
                const showWarning = missing || exceedsStock;
                const warningId = `cart-stock-warning-${item.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

                return (
                  <article
                    className={`bonsai-cart-item${available ? '' : ' is-unavailable'}`}
                    key={item.id}
                    aria-describedby={showWarning ? warningId : undefined}
                  >
                    {product ? (
                      <Link
                        to={`/producto/${product.slug}`}
                        className="bonsai-cart-item-thumb"
                        aria-label={`Ver detalle de ${product.name}`}
                      >
                        <img
                          src={productImage(product)}
                          alt={product.name}
                          width={120}
                          height={82}
                          loading="lazy"
                        />
                      </Link>
                    ) : (
                      <div className="bonsai-cart-item-thumb" aria-hidden="true">
                        <img src={DEFAULT_PRODUCT_IMAGE} alt="" width={120} height={82} />
                      </div>
                    )}

                    <div className="bonsai-cart-item-info">
                      {product ? (
                        <Link to={`/producto/${product.slug}`} className="bonsai-cart-item-title">
                          {product.name}
                        </Link>
                      ) : (
                        <span className="bonsai-cart-item-title">No disponible</span>
                      )}
                      <p className="bonsai-cart-item-meta">
                        {product
                          ? `${product.species} · ${product.heightCm} cm · ${product.pot}`
                          : 'El producto ya no está publicado o fue retirado del catálogo.'}
                      </p>
                      {product && (
                        <p className="bonsai-cart-item-unit">
                          {formatUsd(item.unitPriceCents)} c/u
                        </p>
                      )}
                    </div>

                    <div className="bonsai-cart-item-side">
                      <QuantityControl
                        value={item.qty}
                        min={1}
                        max={Math.max(1, product?.stock ?? item.qty)}
                        onChange={(next) => handleSetQty(item, next)}
                        disabled={!available || outOfStock}
                        label={`Cantidad de ${name}`}
                        decreaseLabel={`Disminuir cantidad de ${name}`}
                        increaseLabel={`Aumentar cantidad de ${name}`}
                      />
                      <p className="bonsai-cart-item-subtotal">
                        {product ? formatUsd(item.subtotalCents) : '—'}
                      </p>
                      <button
                        type="button"
                        className="bonsai-cart-remove"
                        aria-label={`Eliminar ${name} del carrito`}
                        title={`Eliminar ${name}`}
                        onClick={() => handleRemove(item)}
                      >
                        <span className="icon icon-trash" aria-hidden="true" />
                      </button>
                    </div>

                    {showWarning && (
                      <div className="bonsai-stock-warning" id={warningId} role="alert">
                        <p>
                          {missing
                            ? 'Producto no disponible: ya no está publicado o fue retirado del catálogo. Quitalo para continuar.'
                            : outOfStock
                              ? `${name} está agotado. Quitalo del carrito para continuar.`
                              : `Solo hay ${product?.stock} ${product?.stock === 1 ? 'unidad disponible' : 'unidades disponibles'} de ${name}. Ajustá la cantidad para continuar.`}
                        </p>
                        {product && exceedsStock && !outOfStock ? (
                          <button
                            type="button"
                            className="bonsai-adjust-btn"
                            onClick={() => {
                              void adjustToStock(item);
                            }}
                          >
                            Ajustar a {product.stock}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="bonsai-adjust-btn"
                            onClick={() => handleRemove(item)}
                          >
                            Quitar
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            <aside className="bonsai-cart-summary" aria-label="Resumen del pedido">
              <h2 className="title bonsai-cart-summary-title">Resumen del pedido</h2>
              <div className="bonsai-cart-summary-row">
                <span>Unidades</span>
                <strong>{count}</strong>
              </div>
              <div className="bonsai-cart-summary-row">
                <span>Subtotal</span>
                <strong>{formatUsd(subtotalCents)}</strong>
              </div>
              <div className="bonsai-cart-summary-total">
                <span>Total</span>
                <strong>{formatUsd(subtotalCents)}</strong>
              </div>
              <p className="bonsai-cart-summary-note">
                Los importes están en dólares y se calculan en centavos. El pago es simulado en
                esta demo.
              </p>
              {unavailableCount > 0 ? (
                <>
                  <button
                    type="button"
                    className="tf-btn primary bonsai-cart-summary-cta"
                    disabled
                    aria-describedby="cart-checkout-blocked"
                  >
                    Ir al checkout
                  </button>
                  <p
                    className="bonsai-stock-warning"
                    id="cart-checkout-blocked"
                    role="alert"
                  >
                    {unavailableCount === 1
                      ? 'Tenés 1 producto no disponible en el carrito. Quitalo para continuar al checkout.'
                      : `Tenés ${unavailableCount} productos no disponibles en el carrito. Quitalos para continuar al checkout.`}
                  </p>
                </>
              ) : (
                <Link to="/checkout" className="tf-btn primary bonsai-cart-summary-cta">
                  Ir al checkout
                </Link>
              )}
              <Link to="/catalogo" className="bonsai-cart-continue">
                Seguir explorando bonsáis
              </Link>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
