import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  DEFAULT_SHIPPING_METHOD,
  SHIPPING_METHODS,
  getShippingMethod,
} from '../checkout/shipping';
import {
  couponDiscountCents,
  couponsRepository,
  normalizeCouponCode,
} from '../db/couponsRepository';
import { isValidEmail } from '../db/authRepository';
import {
  CouponError,
  createOrder,
  EmptyCartError,
  OrderStockError,
  OrderUnavailableError,
} from '../db/ordersRepository';
import { formatUsd } from '../lib/format';
import { usePageMeta } from '../seo/usePageMeta';
import type { CouponRecord, ShippingAddress, ShippingMethodId } from '../types';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';

type AddressErrors = Partial<Record<keyof ShippingAddress, string>>;

const emptyAddress = (name: string, email: string): ShippingAddress => ({
  name,
  email,
  phone: '',
  street: '',
  city: '',
  postalCode: '',
  country: '',
});

export function CheckoutPage() {
  const { db, status } = useStore();
  const { user } = useAuth();
  const {
    items,
    subtotalCents,
    unavailableCount,
    loading: cartLoading,
    refresh,
  } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState<ShippingAddress>(emptyAddress('', ''));
  const [seeded, setSeeded] = useState(false);
  const [shippingMethod, setShippingMethod] =
    useState<ShippingMethodId>(DEFAULT_SHIPPING_METHOD);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  usePageMeta({
    title: 'Finalizar compra',
    description:
      'Completá tus datos de envío y confirmá tu pedido simulado. Demo local: no se procesan pagos reales.',
    path: '/checkout',
  });

  useEffect(() => {
    if (user && !seeded) {
      setAddress((previous) =>
        previous.name || previous.email
          ? previous
          : { ...previous, name: user.name, email: user.email },
      );
      setSeeded(true);
    }
  }, [user, seeded]);

  const shipping = getShippingMethod(shippingMethod) ?? SHIPPING_METHODS[0];
  const discountCents = useMemo(
    () => (appliedCoupon ? couponDiscountCents(subtotalCents, appliedCoupon) : 0),
    [appliedCoupon, subtotalCents],
  );
  const totalCents = subtotalCents - discountCents + shipping.priceCents;

  const setField = (field: keyof ShippingAddress, value: string) => {
    setAddress((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const applyCoupon = async () => {
    setCouponError(null);
    const code = normalizeCouponCode(couponInput);
    if (!code) {
      setCouponError('Escribe un código de cupón.');
      return;
    }
    if (!db) {
      setCouponError('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    const coupon = await couponsRepository.getByCode(db, code);
    if (!coupon) {
      setAppliedCoupon(null);
      setCouponError('El cupón ingresado no existe.');
      return;
    }
    if (
      !coupon.active ||
      coupon.type !== 'percent' ||
      !Number.isInteger(coupon.value) ||
      coupon.value < 1 ||
      coupon.value > 100
    ) {
      setAppliedCoupon(null);
      setCouponError(`El cupón ${coupon.code} no es válido o no está activo.`);
      return;
    }
    setAppliedCoupon(coupon);
    setCouponInput(coupon.code);
    toast.success(`Cupón ${coupon.code} aplicado: ${coupon.value} % de descuento.`);
  };

  const validate = (): AddressErrors => {
    const nextErrors: AddressErrors = {};
    if (!address.name.trim()) nextErrors.name = 'Escribe el nombre completo.';
    if (!isValidEmail(address.email)) nextErrors.email = 'Escribe un correo válido.';
    if (address.phone.trim().length < 6) nextErrors.phone = 'Escribe un teléfono válido.';
    if (!address.street.trim()) nextErrors.street = 'Escribe la calle y el número.';
    if (!address.city.trim()) nextErrors.city = 'Escribe la ciudad.';
    if (!address.postalCode.trim()) nextErrors.postalCode = 'Escribe el código postal.';
    if (!address.country.trim()) nextErrors.country = 'Escribe el país.';
    return nextErrors;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (unavailableCount > 0) {
      setFormError(
        'Tenés productos no disponibles en el carrito. Quitalos desde el carrito antes de confirmar el pedido.',
      );
      return;
    }
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;
    if (!db || !user) {
      setFormError('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    if (submitting) return;

    setSubmitting(true);
    try {
      const order = await createOrder(db, {
        userId: user.id,
        shippingAddress: {
          ...address,
          name: address.name.trim(),
          email: address.email.trim(),
          phone: address.phone.trim(),
          street: address.street.trim(),
          city: address.city.trim(),
          postalCode: address.postalCode.trim(),
          country: address.country.trim(),
        },
        shippingMethod,
        couponCode: appliedCoupon?.code,
      });
      await refresh();
      toast.success(`Pedido ${order.id} creado. ¡Gracias por tu compra!`);
      navigate(`/pedido/${order.id}`, { replace: true });
    } catch (error) {
      if (error instanceof OrderStockError) {
        setFormError(
          `${error.message} Podés ajustar las cantidades en el carrito y volver a intentarlo.`,
        );
      } else if (error instanceof OrderUnavailableError) {
        setFormError(
          `${error.message} Quitá los productos no disponibles del carrito y volvé a intentarlo.`,
        );
      } else if (error instanceof CouponError) {
        setAppliedCoupon(null);
        setCouponError(error.message);
        setFormError(
          `${error.message} Quitá o corregí el cupón en el resumen antes de confirmar.`,
        );
      } else if (error instanceof EmptyCartError) {
        setFormError(error.message);
      } else {
        setFormError(
          error instanceof Error
            ? error.message
            : 'No se pudo crear el pedido. Intenta nuevamente.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const textField = (
    field: keyof ShippingAddress,
    label: string,
    autoComplete: string,
    placeholder: string,
  ) => (
    <fieldset className="box-fieldset">
      <label htmlFor={`checkout-${field}`}>
        {label}
        <span>*</span>:
      </label>
      <input
        id={`checkout-${field}`}
        name={field}
        type="text"
        autoComplete={autoComplete}
        className="form-contact style-1"
        placeholder={placeholder}
        value={address[field]}
        onChange={(event) => setField(field, event.target.value)}
        aria-invalid={Boolean(errors[field])}
        aria-describedby={errors[field] ? `checkout-${field}-error` : undefined}
      />
      {errors[field] && (
        <p className="bonsai-field-error" id={`checkout-${field}-error`}>
          {errors[field]}
        </p>
      )}
    </fieldset>
  );

  if (status === 'ready' && !cartLoading && items.length === 0 && !submitting) {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-notice" role="status">
            <h1 className="h4 fw-7">Tu carrito está vacío</h1>
            <p className="mt-12 text-variant-1">
              Agrega un bonsái desde el catálogo para poder confirmar un pedido.
            </p>
            <Link to="/catalogo" className="tf-btn primary mt-20">
              Explorar catálogo
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="flat-section bonsai-checkout-page">
      <div className="container">
        <div className="text-center bonsai-checkout-header">
          <div className="text-subtitle text-primary">Compra</div>
          <h1 className="mt-4">Finalizar compra</h1>
        </div>

        <p className="bonsai-demo-notice bonsai-checkout-notice" role="note">
          Pago simulado: esta demo no pide ni guarda datos de tarjeta. El pedido se crea solo
          en el almacenamiento local de este navegador.
        </p>

        {unavailableCount > 0 && (
          <div className="bonsai-form-alert" role="alert">
            <p>
              {unavailableCount === 1
                ? 'Hay 1 producto no disponible en tu carrito. Quitalo desde el carrito para poder confirmar el pedido.'
                : `Hay ${unavailableCount} productos no disponibles en tu carrito. Quitalos desde el carrito para poder confirmar el pedido.`}
            </p>
            <Link to="/carrito" className="bonsai-inline-link">
              Ir al carrito
            </Link>
          </div>
        )}

        {formError && (
          <div className="bonsai-form-alert" role="alert">
            <p>{formError}</p>
            <Link to="/carrito" className="bonsai-inline-link">
              Ir al carrito
            </Link>
          </div>
        )}

        <form onSubmit={onSubmit} noValidate className="bonsai-checkout-layout">
          <div className="bonsai-checkout-form">
            <div className="flat-account bg-surface bonsai-checkout-card">
              <h2 className="title">Datos de contacto y envío</h2>
              {textField('name', 'Nombre y apellido', 'name', 'Tu nombre')}
              {textField('email', 'Correo', 'email', 'tu@correo.demo')}
              {textField('phone', 'Teléfono', 'tel', 'Ej.: +54 11 5555 5555')}
              {textField('street', 'Calle y número', 'street-address', 'Calle 123')}
              {textField('city', 'Ciudad', 'address-level2', 'Ciudad')}
              {textField('postalCode', 'Código postal', 'postal-code', 'C1000')}
              {textField('country', 'País', 'country-name', 'País')}
            </div>

            <div className="flat-account bg-surface bonsai-checkout-card">
              <h2 className="title">Método de envío</h2>
              <div className="bonsai-shipping-options">
                {SHIPPING_METHODS.map((method) => (
                  <label key={method.id} className="bonsai-shipping-option">
                    <input
                      type="radio"
                      name="shippingMethod"
                      value={method.id}
                      checked={shippingMethod === method.id}
                      onChange={() => setShippingMethod(method.id)}
                    />
                    <span className="bonsai-shipping-option-text">
                      <span className="fw-5 text-black">{method.label}</span>
                      <span className="text-variant-1 caption-1">{method.description}</span>
                    </span>
                    <span className="fw-5">{formatUsd(method.priceCents)}</span>
                  </label>
                ))}
              </div>

              <h2 className="title mt-28">Cupón de descuento</h2>
              <div className="bonsai-coupon-row">
                <input
                  id="checkout-coupon"
                  type="text"
                  className="form-contact style-1"
                  placeholder="BONSAI10"
                  value={couponInput}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setCouponInput(nextValue);
                    setCouponError(null);
                    if (
                      appliedCoupon &&
                      normalizeCouponCode(nextValue) !== appliedCoupon.code
                    ) {
                      setAppliedCoupon(null);
                    }
                  }}
                  aria-label="Código de cupón"
                  aria-invalid={Boolean(couponError)}
                  aria-describedby={couponError ? 'checkout-coupon-error' : undefined}
                />
                <button
                  type="button"
                  className="tf-btn secondary"
                  onClick={() => void applyCoupon()}
                >
                  Aplicar
                </button>
              </div>
              {couponError && (
                <p className="bonsai-field-error" id="checkout-coupon-error">
                  {couponError}
                </p>
              )}
              {appliedCoupon && (
                <p className="bonsai-coupon-applied" role="status">
                  Cupón <strong>{appliedCoupon.code}</strong> aplicado (
                  {appliedCoupon.value} % de descuento).{' '}
                  <button
                    type="button"
                    className="bonsai-inline-link"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                    }}
                  >
                    Quitar
                  </button>
                </p>
              )}

              <h2 className="title mt-28">Pago</h2>
              <p className="text-variant-1">
                Método simulado: no se solicitan datos de tarjeta. En una tienda real aquí
                iría la pasarela de pago.
              </p>
            </div>
          </div>

          <aside className="bonsai-cart-summary bonsai-checkout-summary" aria-label="Resumen del pedido">
            <h2 className="title bonsai-cart-summary-title">Resumen del pedido</h2>
            <ul className="bonsai-checkout-summary-items">
              {items.map((item) => (
                <li key={item.id}>
                  <span>
                    {item.available ? (item.product?.name ?? 'Producto') : 'No disponible'} ×{' '}
                    {item.qty}
                  </span>
                  <span>
                    {item.available ? formatUsd(item.subtotalCents) : 'No disponible'}
                  </span>
                </li>
              ))}
            </ul>
            <div className="bonsai-cart-summary-row">
              <span>Subtotal</span>
              <strong>{formatUsd(subtotalCents)}</strong>
            </div>
            {discountCents > 0 && (
              <div className="bonsai-cart-summary-row">
                <span>Descuento ({appliedCoupon?.code})</span>
                <strong>−{formatUsd(discountCents)}</strong>
              </div>
            )}
            <div className="bonsai-cart-summary-row">
              <span>Envío ({shipping.label})</span>
              <strong>{formatUsd(shipping.priceCents)}</strong>
            </div>
            <div className="bonsai-cart-summary-total">
              <span>Total</span>
              <strong>{formatUsd(totalCents)}</strong>
            </div>
            <button
              type="submit"
              className="tf-btn primary bonsai-cart-summary-cta"
              disabled={submitting || unavailableCount > 0}
              aria-busy={submitting}
            >
              {submitting ? 'Creando pedido simulado…' : 'Confirmar pedido simulado'}
            </button>
            <Link to="/carrito" className="bonsai-cart-continue">
              Volver al carrito
            </Link>
          </aside>
        </form>
      </div>
    </section>
  );
}
