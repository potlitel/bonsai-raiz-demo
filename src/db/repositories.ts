import type {
  Article,
  CartItemRecord,
  Category,
  FavoriteRecord,
  HomeContent,
  MetaRecord,
  Product,
  ProductQueryFilters,
  ProductSort,
  Review,
  Settings,
} from '../types';
import { requestToPromise, runTx, txDone } from './database';

export const DEFAULT_SETTINGS: Settings = {
  name: 'Bonsái & Raíz',
  locale: 'es',
  currency: 'USD',
};

export class StockError extends Error {
  readonly code = 'STOCK_INSUFICIENTE';
  readonly available: number;

  constructor(available: number) {
    super(
      available > 0
        ? `Stock insuficiente. Solo hay ${available} ${available === 1 ? 'unidad disponible' : 'unidades disponibles'}.`
        : 'El producto está agotado.',
    );
    this.name = 'StockError';
    this.available = Math.max(0, available);
    Object.setPrototypeOf(this, StockError.prototype);
  }
}

function getAll<T>(
  db: IDBDatabase,
  store: 'products' | 'categories' | 'reviews' | 'articles',
): Promise<T[]> {
  const request = db.transaction(store, 'readonly').objectStore(store).getAll() as IDBRequest<T[]>;
  return requestToPromise(request);
}

function compareRelevance(a: Product, b: Product): number {
  return (
    b.featured - a.featured ||
    b.createdAt.localeCompare(a.createdAt) ||
    a.name.localeCompare(b.name, 'es')
  );
}

function sortProducts(products: Product[], sort: ProductSort = 'relevancia'): Product[] {
  const sorted = [...products];
  switch (sort) {
    case 'precio-asc':
      return sorted.sort(
        (a, b) => a.priceCents - b.priceCents || compareRelevance(a, b),
      );
    case 'precio-desc':
      return sorted.sort(
        (a, b) => b.priceCents - a.priceCents || compareRelevance(a, b),
      );
    case 'novedades':
      return sorted.sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt) || compareRelevance(a, b),
      );
    case 'relevancia':
    default:
      return sorted.sort(compareRelevance);
  }
}

function matchesText(product: Product, query: string): boolean {
  return [product.name, product.species, product.description].some((value) =>
    value.toLocaleLowerCase('es').includes(query),
  );
}

export const productsRepository = {
  async list(db: IDBDatabase): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    return products.sort((a, b) => b.featured - a.featured || a.name.localeCompare(b.name, 'es'));
  },

  async query(db: IDBDatabase, filters: ProductQueryFilters = {}): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    const query = filters.q?.trim().toLocaleLowerCase('es') ?? '';
    const filtered = products.filter((product) => {
      if (filters.categoryId && product.categoryId !== filters.categoryId) return false;
      if (
        typeof filters.minCents === 'number' &&
        Number.isFinite(filters.minCents) &&
        product.priceCents < filters.minCents
      ) {
        return false;
      }
      if (
        typeof filters.maxCents === 'number' &&
        Number.isFinite(filters.maxCents) &&
        product.priceCents > filters.maxCents
      ) {
        return false;
      }
      if (filters.difficulty && product.difficulty !== filters.difficulty) return false;
      if (filters.inStockOnly && product.stock <= 0) return false;
      if (query && !matchesText(product, query)) return false;
      return true;
    });
    return sortProducts(filtered, filters.sort);
  },

  async getBySlug(db: IDBDatabase, slug: string): Promise<Product | undefined> {
    const index = db.transaction('products', 'readonly').objectStore('products').index('slug');
    return (await requestToPromise(index.get(slug))) as Product | undefined;
  },

  async listRelated(
    db: IDBDatabase,
    categoryId: string,
    excludeProductId: string,
    limit = 4,
  ): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    return sortProducts(
      products.filter(
        (product) => product.categoryId === categoryId && product.id !== excludeProductId,
      ),
      'relevancia',
    ).slice(0, Math.max(0, limit));
  },

  async getByIds(db: IDBDatabase, ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const products = await getAll<Product>(db, 'products');
    const byId = new Map(products.map((product) => [product.id, product]));
    return Array.from(new Set(ids))
      .map((id) => byId.get(id))
      .filter((product): product is Product => product !== undefined);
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

function ownerProductKey(ownerId: string, productId: string): string {
  return `${ownerId}:${productId}`;
}

function assertQty(qty: number, allowZero: boolean): void {
  if (!Number.isInteger(qty) || qty < (allowZero ? 0 : 1)) {
    throw new RangeError(
      allowZero
        ? 'La cantidad debe ser un número entero mayor o igual a 0.'
        : 'La cantidad debe ser un número entero mayor a 0.',
    );
  }
}

export const cartRepository = {
  async listByOwner(db: IDBDatabase, ownerId: string): Promise<CartItemRecord[]> {
    const index = db.transaction('cartItems', 'readonly').objectStore('cartItems').index('ownerId');
    const items = (await requestToPromise(index.getAll(ownerId))) as CartItemRecord[];
    return items.sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  },

  async add(
    db: IDBDatabase,
    ownerId: string,
    productId: string,
    qty: number,
  ): Promise<CartItemRecord> {
    assertQty(qty, false);
    return runTx(db, ['products', 'cartItems'], 'readwrite', async (tx) => {
      const product = (await requestToPromise(
        tx.objectStore('products').get(productId),
      )) as Product | undefined;
      if (!product) {
        throw new Error('El producto ya no está disponible.');
      }
      const cart = tx.objectStore('cartItems');
      const id = ownerProductKey(ownerId, productId);
      const existing = (await requestToPromise(cart.get(id))) as CartItemRecord | undefined;
      const nextQty = (existing?.qty ?? 0) + qty;
      if (product.stock <= 0 || nextQty > product.stock) {
        throw new StockError(product.stock);
      }
      const record: CartItemRecord = {
        id,
        ownerId,
        productId,
        qty: nextQty,
        addedAt: existing?.addedAt ?? new Date().toISOString(),
      };
      await requestToPromise(cart.put(record));
      return record;
    });
  },

  async setQty(
    db: IDBDatabase,
    ownerId: string,
    productId: string,
    qty: number,
  ): Promise<CartItemRecord | null> {
    assertQty(qty, true);
    return runTx(db, ['products', 'cartItems'], 'readwrite', async (tx) => {
      const cart = tx.objectStore('cartItems');
      const id = ownerProductKey(ownerId, productId);
      if (qty === 0) {
        await requestToPromise(cart.delete(id));
        return null;
      }
      const product = (await requestToPromise(
        tx.objectStore('products').get(productId),
      )) as Product | undefined;
      if (!product) {
        throw new Error('El producto ya no está disponible.');
      }
      if (product.stock <= 0 || qty > product.stock) {
        throw new StockError(product.stock);
      }
      const existing = (await requestToPromise(cart.get(id))) as CartItemRecord | undefined;
      const record: CartItemRecord = {
        id,
        ownerId,
        productId,
        qty,
        addedAt: existing?.addedAt ?? new Date().toISOString(),
      };
      await requestToPromise(cart.put(record));
      return record;
    });
  },

  async remove(db: IDBDatabase, ownerId: string, productId: string): Promise<void> {
    await cartRepository.setQty(db, ownerId, productId, 0);
  },
};

export const favoritesRepository = {
  async listByOwner(db: IDBDatabase, ownerId: string): Promise<FavoriteRecord[]> {
    const index = db.transaction('favorites', 'readonly').objectStore('favorites').index('ownerId');
    const records = (await requestToPromise(index.getAll(ownerId))) as FavoriteRecord[];
    return records.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  },

  async toggle(db: IDBDatabase, ownerId: string, productId: string): Promise<boolean> {
    return runTx(db, 'favorites', 'readwrite', async (tx) => {
      const favorites = tx.objectStore('favorites');
      const id = ownerProductKey(ownerId, productId);
      const existing = (await requestToPromise(favorites.get(id))) as FavoriteRecord | undefined;
      if (existing) {
        await requestToPromise(favorites.delete(id));
        return false;
      }
      const record: FavoriteRecord = {
        id,
        ownerId,
        productId,
        addedAt: new Date().toISOString(),
      };
      await requestToPromise(favorites.put(record));
      return true;
    });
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

export function bindRepositories(db: IDBDatabase) {
  return {
    products: {
      query: (filters?: ProductQueryFilters) => productsRepository.query(db, filters),
      getBySlug: (slug: string) => productsRepository.getBySlug(db, slug),
      listRelated: (categoryId: string, excludeProductId: string, limit?: number) =>
        productsRepository.listRelated(db, categoryId, excludeProductId, limit),
      getByIds: (ids: string[]) => productsRepository.getByIds(db, ids),
    },
    cart: {
      listByOwner: (ownerId: string) => cartRepository.listByOwner(db, ownerId),
      add: (ownerId: string, productId: string, qty: number) =>
        cartRepository.add(db, ownerId, productId, qty),
      setQty: (ownerId: string, productId: string, qty: number) =>
        cartRepository.setQty(db, ownerId, productId, qty),
      remove: (ownerId: string, productId: string) =>
        cartRepository.remove(db, ownerId, productId),
    },
    favorites: {
      listByOwner: (ownerId: string) => favoritesRepository.listByOwner(db, ownerId),
      toggle: (ownerId: string, productId: string) =>
        favoritesRepository.toggle(db, ownerId, productId),
    },
  };
}

export type BoundRepositories = ReturnType<typeof bindRepositories>;
