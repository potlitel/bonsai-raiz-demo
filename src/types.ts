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

export interface Review {
  id: string;
  productId: string;
  author: string;
  role: string;
  rating: number;
  text: string;
  date: string;
  avatar?: string;
  featured: 0 | 1;
}

export interface ArticleBlock {
  type: 'paragraph' | 'heading' | 'list';
  text?: string;
  items?: string[];
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  publishedAt: string;
  category: string;
  author: string;
  readTime?: string;
  featured: 0 | 1;
  body: ArticleBlock[];
}

export interface HeroSlide {
  id: string;
  image: string;
  title: string;
  highlight: string;
  subtitle: string;
  alt: string;
}

export interface ServiceItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface CounterItem {
  id: string;
  value: number;
  label: string;
}

export interface BenefitItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  image: string;
  alt: string;
}

export interface PartnerItem {
  id: string;
  name: string;
}

export interface ContactInfo {
  description: string;
  address: string;
  phone: string;
  email: string;
}

export interface HomeContent {
  hero: HeroSlide[];
  services: ServiceItem[];
  counters: CounterItem[];
  benefits: BenefitItem[];
  team: TeamMember[];
  partners: PartnerItem[];
  contact: ContactInfo;
}

export interface Settings {
  name: string;
  locale: 'es';
  currency: 'USD';
}

export type ProductSort = 'relevancia' | 'precio-asc' | 'precio-desc' | 'novedades';

export interface ProductQueryFilters {
  categoryId?: string;
  minCents?: number;
  maxCents?: number;
  difficulty?: Difficulty;
  inStockOnly?: boolean;
  q?: string;
  sort?: ProductSort;
}

export interface CartItemRecord {
  id: string;
  ownerId: string;
  productId: string;
  qty: number;
  addedAt: string;
}

export interface FavoriteRecord {
  id: string;
  ownerId: string;
  productId: string;
  addedAt: string;
}

export interface MetaRecord<T = unknown> {
  key: string;
  value: T;
}
