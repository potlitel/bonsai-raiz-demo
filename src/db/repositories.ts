import type {
  Article,
  Category,
  HomeContent,
  MetaRecord,
  Product,
  Review,
  Settings,
} from '../types';
import { requestToPromise, txDone } from './database';

export const DEFAULT_SETTINGS: Settings = {
  name: 'Bonsái & Raíz',
  locale: 'es',
  currency: 'USD',
};

function getAll<T>(
  db: IDBDatabase,
  store: 'products' | 'categories' | 'reviews' | 'articles',
): Promise<T[]> {
  const request = db.transaction(store, 'readonly').objectStore(store).getAll() as IDBRequest<T[]>;
  return requestToPromise(request);
}

export const productsRepository = {
  async list(db: IDBDatabase): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    return products.sort((a, b) => b.featured - a.featured || a.name.localeCompare(b.name, 'es'));
  },

  async getBySlug(db: IDBDatabase, slug: string): Promise<Product | undefined> {
    const index = db.transaction('products', 'readonly').objectStore('products').index('slug');
    return (await requestToPromise(index.get(slug))) as Product | undefined;
  },
};

export const categoriesRepository = {
  async list(db: IDBDatabase): Promise<Category[]> {
    const categories = await getAll<Category>(db, 'categories');
    return categories.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'));
  },
};

export const reviewsRepository = {
  async list(db: IDBDatabase): Promise<Review[]> {
    return getAll<Review>(db, 'reviews');
  },

  async listFeatured(db: IDBDatabase): Promise<Review[]> {
    const reviews = await getAll<Review>(db, 'reviews');
    return reviews
      .filter((review) => review.featured === 1)
      .sort((a, b) => b.date.localeCompare(a.date));
  },
};

export const articlesRepository = {
  async list(db: IDBDatabase): Promise<Article[]> {
    return getAll<Article>(db, 'articles');
  },

  async listPublished(db: IDBDatabase): Promise<Article[]> {
    const articles = await getAll<Article>(db, 'articles');
    return articles.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  },

  async getBySlug(db: IDBDatabase, slug: string): Promise<Article | undefined> {
    const index = db.transaction('articles', 'readonly').objectStore('articles').index('slug');
    return (await requestToPromise(index.get(slug))) as Article | undefined;
  },
};

async function getMeta<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  const request = db.transaction('meta', 'readonly').objectStore('meta').get(key);
  const record = (await requestToPromise(request)) as MetaRecord<T> | undefined;
  return record?.value;
}

export const metaRepository = {
  get: getMeta,

  async set<T>(db: IDBDatabase, key: string, value: T): Promise<void> {
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put({ key, value } satisfies MetaRecord<T>);
    await txDone(tx);
  },

  async getSettings(db: IDBDatabase): Promise<Settings> {
    return (await getMeta<Settings>(db, 'settings')) ?? DEFAULT_SETTINGS;
  },

  async getContent(db: IDBDatabase): Promise<HomeContent | undefined> {
    return getMeta<HomeContent>(db, 'content');
  },
};
