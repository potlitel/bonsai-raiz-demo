export type Difficulty = 'principiante' | 'intermedio' | 'avanzado';

export type AgeBand = '6-9' | '10-14' | '15+';

export type PotType = 'ceramica' | 'ovalo' | 'rectangular' | 'maceta' | 'bandeja';

export type SpeciesSlug =
  | 'ficus-retusa'
  | 'ficus-variegado'
  | 'ficus-microcarpa'
  | 'carmona'
  | 'schefflera'
  | 'murraya'
  | 'crassula'
  | 'olmo'
  | 'arce'
  | 'olivo'
  | 'pino'
  | 'azalea'
  | 'haya'
  | 'enebro'
  | 'serissa'
  | 'cotoneaster'
  | 'glicina'
  | 'zelkova'
  | 'abedul';

export type ProductStatus = 'borrador' | 'publicado' | 'archivado';

export type ArticleStatus = 'borrador' | 'publicado';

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
  updatedAt: string;
  status: ProductStatus;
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
  publishedAt: string | null;
  category: string;
  author: string;
  readTime?: string;
  featured: 0 | 1;
  body: ArticleBlock[];
  status: ArticleStatus;
  createdAt: string;
  updatedAt: string;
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
  /** Ids de productos sugeridos al pie de las guías (opcional). */
  guideProducts?: string[];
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
  minAgeYears?: number;
  maxAgeYears?: number;
  minHeightCm?: number;
  maxHeightCm?: number;
  potType?: PotType;
  speciesSlugs?: readonly SpeciesSlug[];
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

export interface NewsletterLeadRecord {
  id: string;
  type: 'newsletter';
  email: string;
  createdAt: string;
}

export interface ContactLeadRecord {
  id: string;
  type: 'contact';
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export type LeadRecord = NewsletterLeadRecord | ContactLeadRecord;

export interface ContactLeadInput {
  name: string;
  email: string;
  message: string;
}

export type UserRole = 'customer' | 'admin';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passHash: string;
  salt: string;
  role: UserRole;
  createdAt: string;
}

export interface SessionRecord {
  userId: string;
  createdAt: string;
}

export interface CouponRecord {
  code: string;
  type: 'percent';
  value: number;
  active: boolean;
}

export type ShippingMethodId = 'standard' | 'express';

export interface ShippingAddress {
  name: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export type OrderStatus = 'pendiente' | 'confirmado' | 'enviado' | 'entregado' | 'cancelado';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  slug: string;
  image: string;
  priceCents: number;
  qty: number;
}

export interface OrderRecord {
  id: string;
  ownerId: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  shippingMethod: ShippingMethodId;
  couponCode?: string;
  paymentMethod: 'simulado';
  shippingAddress: ShippingAddress;
  customerName: string;
  customerEmail: string;
  createdAt: string;
}
