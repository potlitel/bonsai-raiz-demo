import type { ShippingMethodId } from '../types';

export interface ShippingMethod {
  id: ShippingMethodId;
  label: string;
  description: string;
  priceCents: number;
}

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'standard',
    label: 'Envío estándar',
    description: '3 a 5 días hábiles, con embalaje protegido.',
    priceCents: 1500,
  },
  {
    id: 'express',
    label: 'Envío exprés',
    description: '1 a 2 días hábiles, prioridad de preparación.',
    priceCents: 3000,
  },
];

export const DEFAULT_SHIPPING_METHOD: ShippingMethodId = 'standard';

export function getShippingMethod(id: string): ShippingMethod | undefined {
  return SHIPPING_METHODS.find((method) => method.id === id);
}
