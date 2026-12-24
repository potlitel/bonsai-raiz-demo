export type Difficulty = 'principiante' | 'intermedio' | 'avanzado';

export interface Product {
  id: string;
  slug: string;
  name: string;
  species: string;
  categoryId: string;
  priceCents: number;
  compareAtCents?: number;
  stock: number;
  badges: string[];
  difficulty: Difficulty;
  ageYears: number;
  heightCm: number;
  pot: string;
  description: string;
  images: string[];
  care?: string;
  featured: 0 | 1;
  rating?: number;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  order: number;
}

export interface Settings {
  name: string;
  locale: 'es';
  currency: 'USD';
}

export interface MetaRecord<T = unknown> {
  key: string;
  value: T;
}
