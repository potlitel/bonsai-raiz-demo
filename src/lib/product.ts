import type { Difficulty, Product } from '../types';

export const DEFAULT_PRODUCT_IMAGE = '/images/bonsai/ficus-retusa.webp';

export function difficultyLabel(difficulty: Difficulty): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

export function productFlags(product: Product): string[] {
  if (product.badges.length > 0) return product.badges;
  return product.featured === 1 ? ['Destacado'] : [];
}

export function productImage(product: Product): string {
  return product.images[0] ?? DEFAULT_PRODUCT_IMAGE;
}

export function productImages(product: Product): string[] {
  return product.images.length > 0 ? product.images : [DEFAULT_PRODUCT_IMAGE];
}

export function productSubtitle(product: Product): string {
  return `${product.species} · ${product.ageYears} años`;
}
