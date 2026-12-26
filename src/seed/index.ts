import categoriesData from './categories.json';
import productsData from './products.json';
import settingsData from './settings.json';
import reviewsData from './reviews.json';
import articlesData from './articles.json';
import contentData from './content.json';
import usersData from './users.json';
import { migrateArticleRecord, migrateProductRecord } from '../lib/editorial';
import type {
  Article,
  Category,
  CouponRecord,
  HomeContent,
  Product,
  Review,
  Settings,
  UserRole,
} from '../types';

export const SEED_VERSION = '2026-12-26.2';

export interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

/** Los JSON semilla se normalizan a v2 en memoria sin duplicar fechas por registro. */
export const seedProducts: Product[] = (productsData as unknown[]).map((record) =>
  migrateProductRecord(record),
);
export const seedCategories = categoriesData as unknown as Category[];
export const seedSettings = settingsData as Settings;
export const seedReviews = reviewsData as unknown as Review[];
export const seedArticles: Article[] = (articlesData as unknown[]).map((record) =>
  migrateArticleRecord(record),
);
export const seedContent = contentData as unknown as HomeContent;
export const seedUsers = usersData as unknown as SeedUser[];

export const seedCoupon: CouponRecord = {
  code: 'BONSAI10',
  type: 'percent',
  value: 10,
  active: true,
};
