import { getShippingMethod } from '../checkout/shipping';
import type {
  CartItemRecord,
  CouponRecord,
  MetaRecord,
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  Product,
  ShippingAddress,
  ShippingMethodId,
} from '../types';
import { productImage } from '../lib/product';
import { requestToPromise, runTx } from './database';
import { couponDiscountCents, normalizeCouponCode } from './couponsRepository';

export class EmptyCartError extends Error {
  readonly code = 'CARRITO_VACIO';

  constructor() {
    super('Tu carrito está vacío. Agrega un bonsái antes de confirmar el pedido.');
    this.name = 'EmptyCartError';
    Object.setPrototypeOf(this, EmptyCartError.prototype);
  }
}

/** Stock insuficiente al confirmar un pedido (dominio de checkout). */
export class OrderStockError extends Error {
  readonly code = 'STOCK_INSUFICIENTE';
  readonly productId: string;
  readonly productName: string;
  readonly available: number;

  constructor(productId: string, productName: string, available: number) {
    super(
      available > 0
        ? `Stock insuficiente para ${productName}: solo hay ${available} ${available === 1 ? 'unidad disponible' : 'unidades disponibles'}.`
        : `${productName} está agotado y no se puede confirmar el pedido.`,
    );
    this.name = 'OrderStockError';
    this.productId = productId;
    this.productName = productName;
    this.available = Math.max(0, available);
    Object.setPrototypeOf(this, OrderStockError.prototype);
  }
}

export class OrderUnavailableError extends Error {
  readonly code = 'PRODUCTO_NO_DISPONIBLE';
  readonly productId: string;

  constructor(productId: string, productName?: string) {
    super(
      productName
        ? `${productName} ya no está disponible para la venta y no se puede confirmar el pedido.`
        : 'Un producto del carrito ya no está disponible para la venta y no se puede confirmar el pedido.',
    );
    this.name = 'OrderUnavailableError';
    this.productId = productId;
    Object.setPrototypeOf(this, OrderUnavailableError.prototype);
  }
}

export type CouponErrorReason = 'missing' | 'inactive' | 'invalid';

export class CouponError extends Error {
  readonly code = 'CUPON_INVALIDO';
  readonly reason: CouponErrorReason;

  constructor(reason: CouponErrorReason = 'invalid') {
    super(
      reason === 'missing'
        ? 'El cupón ingresado no existe.'
        : reason === 'inactive'
          ? 'El cupón ingresado no es válido o no está activo.'
          : 'El cupón ingresado no es válido.',
    );
    this.name = 'CouponError';
    this.reason = reason;
    Object.setPrototypeOf(this, CouponError.prototype);
  }
}

export interface CreateOrderInput {
  userId: string;
  shippingAddress: ShippingAddress;
  shippingMethod: ShippingMethodId;
  couponCode?: string;
}

function formatOrderId(counter: number): string {
  return `BNS-${String(counter).padStart(4, '0')}`;
}

export async function createOrder(
  db: IDBDatabase,
  input: CreateOrderInput,
): Promise<OrderRecord> {
  const shipping = getShippingMethod(input.shippingMethod);
  if (!shipping) {
    throw new Error('El método de envío elegido no es válido.');
  }

  const ownerId = `u:${input.userId}`;

  return runTx<OrderRecord>(
    db,
    ['products', 'orders', 'cartItems', 'meta', 'coupons'],
    'readwrite',
    async (tx) => {
      const products = tx.objectStore('products');
      const orders = tx.objectStore('orders');
      const cart = tx.objectStore('cartItems');
      const meta = tx.objectStore('meta');
      const coupons = tx.objectStore('coupons');

      const cartItems = (await requestToPromise(
        cart.index('ownerId').getAll(ownerId),
      )) as CartItemRecord[];
      if (cartItems.length === 0) {
        throw new EmptyCartError();
      }

      const resolved: { item: CartItemRecord; product: Product }[] = [];
      for (const item of cartItems) {
        const product = (await requestToPromise(products.get(item.productId))) as
          | Product
          | undefined;
        if (!product || product.status !== 'publicado') {
          throw new OrderUnavailableError(item.productId, product?.name);
        }
        if (product.stock < item.qty) {
          throw new OrderStockError(product.id, product.name, product.stock);
        }
        resolved.push({ item, product });
      }

      // Revalidación atómica del cupón dentro de la transacción: si cambió o
      // desapareció, se aborta todo (sin pedido, sin stock, sin tocar carrito).
      let couponCode: string | undefined;
      let discountPercent: number | null = null;
      const normalizedCoupon = input.couponCode ? normalizeCouponCode(input.couponCode) : '';
      if (normalizedCoupon) {
        const coupon = (await requestToPromise(coupons.get(normalizedCoupon))) as
          | CouponRecord
          | undefined;
        if (!coupon) throw new CouponError('missing');
        if (!coupon.active) throw new CouponError('inactive');
        if (
          coupon.type !== 'percent' ||
          !Number.isInteger(coupon.value) ||
          coupon.value < 1 ||
          coupon.value > 100
        ) {
          throw new CouponError('invalid');
        }
        couponCode = coupon.code;
        discountPercent = coupon.value;
      }

      const counterRecord = (await requestToPromise(meta.get('orderCounter'))) as
        | MetaRecord<number>
        | undefined;
      const counter = typeof counterRecord?.value === 'number' ? counterRecord.value : 0;
      const next = counter + 1;
      const orderId = formatOrderId(next);

      const items: OrderItemSnapshot[] = resolved.map(({ item, product }) => ({
        productId: product.id,
        name: product.name,
        slug: product.slug,
        image: productImage(product),
        priceCents: product.priceCents,
        qty: item.qty,
      }));
      const subtotalCents = items.reduce((total, item) => total + item.priceCents * item.qty, 0);
      const discountCents =
        discountPercent !== null
          ? couponDiscountCents(subtotalCents, {
              code: couponCode ?? '',
              type: 'percent',
              value: discountPercent,
              active: true,
            })
          : 0;
      const shippingCents = shipping.priceCents;
      const totalCents = subtotalCents - discountCents + shippingCents;

      const order: OrderRecord = {
        id: orderId,
        ownerId,
        status: 'pendiente',
        items,
        subtotalCents,
        discountCents,
        shippingCents,
        totalCents,
        shippingMethod: shipping.id,
        couponCode,
        paymentMethod: 'simulado',
        shippingAddress: input.shippingAddress,
        customerName: input.shippingAddress.name,
        customerEmail: input.shippingAddress.email,
        createdAt: new Date().toISOString(),
      };

      await requestToPromise(orders.put(order));
      for (const { item, product } of resolved) {
        await requestToPromise(
          products.put({ ...product, stock: product.stock - item.qty }),
        );
        await requestToPromise(cart.delete(item.id));
      }
      await requestToPromise(
        meta.put({ key: 'orderCounter', value: next } satisfies MetaRecord<number>),
      );
      return order;
    },
  );
}

export const ordersRepository = {
  async getById(db: IDBDatabase, id: string): Promise<OrderRecord | undefined> {
    const request = db.transaction('orders', 'readonly').objectStore('orders').get(id);
    return (await requestToPromise(request)) as OrderRecord | undefined;
  },

  async listByOwner(db: IDBDatabase, userId: string): Promise<OrderRecord[]> {
    const index = db
      .transaction('orders', 'readonly')
      .objectStore('orders')
      .index('ownerId');
    const orders = (await requestToPromise(index.getAll(`u:${userId}`))) as OrderRecord[];
    return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async listAll(db: IDBDatabase): Promise<OrderRecord[]> {
    const request = db.transaction('orders', 'readonly').objectStore('orders').getAll();
    const orders = (await requestToPromise(request)) as OrderRecord[];
    return orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  /**
   * Cambia el estado. `cancelado` es terminal y repone stock de los
   * productos que aún existen, en una única transacción.
   */
  async setStatus(
    db: IDBDatabase,
    orderId: string,
    status: OrderStatus,
  ): Promise<OrderRecord> {
    return runTx<OrderRecord>(db, ['orders', 'products'], 'readwrite', async (tx) => {
      const orders = tx.objectStore('orders');
      const products = tx.objectStore('products');
      const order = (await requestToPromise(orders.get(orderId))) as
        | OrderRecord
        | undefined;
      if (!order) {
        throw new Error('El pedido ya no existe.');
      }
      if (order.status === 'cancelado') {
        throw new Error('Un pedido cancelado no puede cambiar de estado.');
      }
      if (status === 'cancelado') {
        for (const item of order.items) {
          const product = (await requestToPromise(products.get(item.productId))) as
            | Product
            | undefined;
          if (product) {
            await requestToPromise(
              products.put({ ...product, stock: product.stock + item.qty }),
            );
          }
        }
      }
      const updated: OrderRecord = { ...order, status };
      await requestToPromise(orders.put(updated));
      return updated;
    });
  },
};
