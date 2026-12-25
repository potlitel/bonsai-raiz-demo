import categoriesData from './categories.json';
import productsData from './products.json';
import settingsData from './settings.json';
import reviewsData from './reviews.json';
import articlesData from './articles.json';
import contentData from './content.json';
import type { Article, Category, HomeContent, Product, Review, Settings } from '../types';

export const SEED_VERSION = '2026-12-25.1';

export const seedProducts = productsData as unknown as Product[];
export const seedCategories = categoriesData as unknown as Category[];
export const seedSettings = settingsData as Settings;
export const seedReviews = reviewsData as unknown as Review[];
export const seedArticles = articlesData as unknown as Article[];
export const seedContent = contentData as unknown as HomeContent;
