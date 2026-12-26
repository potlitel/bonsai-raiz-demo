import type { CouponRecord } from '../types';
import { requestToPromise } from './database';

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

async function getCouponByCode(
  db: IDBDatabase,
  code: string,
): Promise<CouponRecord | undefined> {
  const normalized = normalizeCouponCode(code);
  if (!normalized) return undefined;
  const request = db.transaction('coupons', 'readonly').objectStore('coupons').get(normalized);
  return (await requestToPromise(request)) as CouponRecord | undefined;
}

export const couponsRepository = {
  async getByCode(db: IDBDatabase, code: string): Promise<CouponRecord | undefined> {
    return getCouponByCode(db, code);
  },

  async getActive(db: IDBDatabase, code: string): Promise<CouponRecord | undefined> {
    const coupon = await getCouponByCode(db, code);
    return coupon && coupon.active ? coupon : undefined;
  },

  async listActive(db: IDBDatabase): Promise<CouponRecord[]> {
    const request = db.transaction('coupons', 'readonly').objectStore('coupons').getAll();
    const coupons = (await requestToPromise(request)) as CouponRecord[];
    return coupons
      .filter((coupon) => coupon.active)
      .sort((a, b) => a.code.localeCompare(b.code));
  },

  /** Consulta administrativa: todos los cupones, activos e inactivos. */
  async listAll(db: IDBDatabase): Promise<CouponRecord[]> {
    const request = db.transaction('coupons', 'readonly').objectStore('coupons').getAll();
    const coupons = (await requestToPromise(request)) as CouponRecord[];
    return coupons.sort((a, b) => a.code.localeCompare(b.code));
  },
};

export function couponDiscountCents(subtotalCents: number, coupon: CouponRecord): number {
  if (coupon.type === 'percent') {
    return Math.round((subtotalCents * coupon.value) / 100);
  }
  return 0;
}
