import categoriesData from './categories.json';
import productsData from './products.json';
import settingsData from './settings.json';
import type { Category, Product, Settings } from '../types';

export const SEED_VERSION = '2026-12-24.2';

export const seedProducts = productsData as unknown as Product[];
export const seedCategories = categoriesData as unknown as Category[];
export const seedSettings = settingsData as Settings;
