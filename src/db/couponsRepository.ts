import type { CouponRecord } from '../types';
import { requestToPromise } from './database';

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

export const couponsRepository = {
  async getActive(db: IDBDatabase, code: string): Promise<CouponRecord | undefined> {
    const normalized = normalizeCouponCode(code);
    if (!normalized) return undefined;
    const request = db.transaction('coupons', 'readonly').objectStore('coupons').get(normalized);
    const coupon = (await requestToPromise(request)) as CouponRecord | undefined;
    return coupon && coupon.active ? coupon : undefined;
  },

  async listActive(db: IDBDatabase): Promise<CouponRecord[]> {
    const request = db.transaction('coupons', 'readonly').objectStore('coupons').getAll();
    const coupons = (await requestToPromise(request)) as CouponRecord[];
    return coupons
      .filter((coupon) => coupon.active)
      .sort((a, b) => a.code.localeCompare(b.code));
  },
};

export function couponDiscountCents(subtotalCents: number, coupon: CouponRecord): number {
  if (coupon.type === 'percent') {
    return Math.round((subtotalCents * coupon.value) / 100);
  }
  return 0;
}
