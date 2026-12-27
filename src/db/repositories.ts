import type {
  Article,
  CartItemRecord,
  Category,
  ContactLeadInput,
  ContactLeadRecord,
  FavoriteRecord,
  HomeContent,
  LeadRecord,
  MetaRecord,
  NewsletterLeadRecord,
  Product,
  ProductQueryFilters,
  ProductSort,
  Review,
  Settings,
} from '../types';
import { newId, compareArticles, comparePublishedArticles } from '../lib/editorial';
import { matchesSpeciesSlugs, potTypeOf } from '../lib/productAttributes';
import { isValidEmail, normalizeEmail } from './authRepository';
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

function isPublishedProduct(product: Product): boolean {
  return product.status === 'publicado';
}

export const productsRepository = {
  /** Consulta pública: solo productos publicados. */
  async list(db: IDBDatabase): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    return products
      .filter(isPublishedProduct)
      .sort((a, b) => b.featured - a.featured || a.name.localeCompare(b.name, 'es'));
  },

  /** Consulta pública: búsqueda y filtros solo sobre productos publicados. */
  async query(db: IDBDatabase, filters: ProductQueryFilters = {}): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    const query = filters.q?.trim().toLocaleLowerCase('es') ?? '';
    const filtered = products.filter((product) => {
      if (!isPublishedProduct(product)) return false;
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
      if (
        typeof filters.minAgeYears === 'number' &&
        Number.isFinite(filters.minAgeYears) &&
        product.ageYears < filters.minAgeYears
      ) {
        return false;
      }
      if (
        typeof filters.maxAgeYears === 'number' &&
        Number.isFinite(filters.maxAgeYears) &&
        product.ageYears > filters.maxAgeYears
      ) {
        return false;
      }
      if (
        typeof filters.minHeightCm === 'number' &&
        Number.isFinite(filters.minHeightCm) &&
        product.heightCm < filters.minHeightCm
      ) {
        return false;
      }
      if (
        typeof filters.maxHeightCm === 'number' &&
        Number.isFinite(filters.maxHeightCm) &&
        product.heightCm > filters.maxHeightCm
      ) {
        return false;
      }
      if (filters.potType && potTypeOf(product.pot) !== filters.potType) return false;
      if (
        filters.speciesSlugs &&
        filters.speciesSlugs.length > 0 &&
        !matchesSpeciesSlugs(product.species, filters.speciesSlugs)
      ) {
        return false;
      }
      if (query && !matchesText(product, query)) return false;
      return true;
    });
    return sortProducts(filtered, filters.sort);
  },

  /** Consulta pública por slug: oculta borradores y archivados. */
  async getBySlug(db: IDBDatabase, slug: string): Promise<Product | undefined> {
    const index = db.transaction('products', 'readonly').objectStore('products').index('slug');
    const product = (await requestToPromise(index.get(slug))) as Product | undefined;
    return product && isPublishedProduct(product) ? product : undefined;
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
        (product) =>
          isPublishedProduct(product) &&
          product.categoryId === categoryId &&
          product.id !== excludeProductId,
      ),
      'relevancia',
    ).slice(0, Math.max(0, limit));
  },

  async getByIds(db: IDBDatabase, ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const products = await getAll<Product>(db, 'products');
    const byId = new Map(
      products.filter(isPublishedProduct).map((product) => [product.id, product]),
    );
    return Array.from(new Set(ids))
      .map((id) => byId.get(id))
      .filter((product): product is Product => product !== undefined);
  },

  /** Consulta administrativa: todos los estados editoriales. */
  async listAll(db: IDBDatabase): Promise<Product[]> {
    const products = await getAll<Product>(db, 'products');
    return products.sort(
      (a, b) =>
        (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt) ||
        a.name.localeCompare(b.name, 'es'),
    );
  },

  /** Consulta administrativa por id: devuelve también borradores y archivados. */
  async getById(db: IDBDatabase, id: string): Promise<Product | undefined> {
    const request = db.transaction('products', 'readonly').objectStore('products').get(id);
    return (await requestToPromise(request)) as Product | undefined;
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

function isPublicArticle(article: Article): boolean {
  return article.status === 'publicado' && article.publishedAt !== null;
}

export const articlesRepository = {
  /** Consulta pública: guías publicadas con fecha, más recientes primero. */
  async listPublished(db: IDBDatabase): Promise<Article[]> {
    const articles = await getAll<Article>(db, 'articles');
    return articles
      .filter(isPublicArticle)
      .sort(comparePublishedArticles);
  },

  /** Artículos del mismo tema; completa con otras guías publicadas si faltan. */
  async listRelatedPublished(
    db: IDBDatabase,
    category: string,
    excludeArticleId: string,
    limit = 3,
  ): Promise<Article[]> {
    const articles = await getAll<Article>(db, 'articles');
    return articles
      .filter(
        (article) =>
          isPublicArticle(article) &&
          article.category === category &&
          article.id !== excludeArticleId,
      )
      .sort(comparePublishedArticles)
      .slice(0, Math.max(0, limit));
  },

  /** Consulta pública por slug: oculta borradores y guías sin fecha. */
  async getPublishedBySlug(db: IDBDatabase, slug: string): Promise<Article | undefined> {
    const index = db.transaction('articles', 'readonly').objectStore('articles').index('slug');
    const article = (await requestToPromise(index.get(slug))) as Article | undefined;
    return article && isPublicArticle(article) ? article : undefined;
  },

  /** Alias público del detalle por slug. */
  async getBySlug(db: IDBDatabase, slug: string): Promise<Article | undefined> {
    return articlesRepository.getPublishedBySlug(db, slug);
  },

  /**
   * Guías relacionadas para el detalle: mismas categoría primero y luego el
   * resto de publicaciones recientes, excluyendo la guía actual.
   */
  async listRelated(db: IDBDatabase, slug: string, limit = 2): Promise<Article[]> {
    const all = await getAll<Article>(db, 'articles');
    const published = all.filter(isPublicArticle);
    const current = published.find((article) => article.slug === slug);
    const others = published
      .filter((article) => article.id !== current?.id && article.slug !== slug)
      .sort((a, b) => {
        if (current) {
          const sameA = a.category === current.category ? 0 : 1;
          const sameB = b.category === current.category ? 0 : 1;
          if (sameA !== sameB) return sameA - sameB;
        }
        return comparePublishedArticles(a, b);
      });
    return others.slice(0, Math.max(0, limit));
  },

  /** Consulta administrativa: todas las guías ordenadas por destacadas y fecha. */
  async listAll(db: IDBDatabase): Promise<Article[]> {
    const articles = await getAll<Article>(db, 'articles');
    return articles.sort(compareArticles);
  },

  /** Consulta administrativa por id: incluye borradores. */
  async getById(db: IDBDatabase, id: string): Promise<Article | undefined> {
    const request = db.transaction('articles', 'readonly').objectStore('articles').get(id);
    return (await requestToPromise(request)) as Article | undefined;
  },
};

export class LeadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LeadValidationError';
    Object.setPrototypeOf(this, LeadValidationError.prototype);
  }
}

export interface NewsletterResult {
  /** `existing` cuando el email normalizado ya estaba suscripto. */
  status: 'created' | 'existing';
  lead: NewsletterLeadRecord;
}

export const leadsRepository = {
  async listAll(db: IDBDatabase): Promise<LeadRecord[]> {
    const request = db.transaction('leads', 'readonly').objectStore('leads').getAll();
    return (await requestToPromise(request)) as LeadRecord[];
  },

  /**
   * Suscribe un email al newsletter demo. Deduplica por email normalizado
   * (minúsculas y sin espacios) recorriendo `leads`; el volumen demo es bajo.
   */
  async addNewsletter(db: IDBDatabase, email: string): Promise<NewsletterResult> {
    if (!isValidEmail(email)) {
      throw new LeadValidationError('Ingresá un correo electrónico válido.');
    }
    const normalized = normalizeEmail(email);
    return runTx(db, 'leads', 'readwrite', async (tx) => {
      const store = tx.objectStore('leads');
      const leads = (await requestToPromise(store.getAll())) as LeadRecord[];
      const existing = leads.find(
        (lead): lead is NewsletterLeadRecord =>
          lead.type === 'newsletter' &&
          normalizeEmail(lead.email) === normalized,
      );
      if (existing) {
        return { status: 'existing', lead: existing };
      }
      const record: NewsletterLeadRecord = {
        id: newId('lead-newsletter'),
        type: 'newsletter',
        email: normalized,
        createdAt: new Date().toISOString(),
      };
      await requestToPromise(store.add(record));
      return { status: 'created', lead: record };
    });
  },

  /** Guarda un mensaje de contacto demo en `leads`. No envía correo. */
  async addContact(db: IDBDatabase, input: ContactLeadInput): Promise<ContactLeadRecord> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    const message = input.message.trim();
    if (!name) throw new LeadValidationError('Escribe tu nombre.');
    if (!isValidEmail(email)) {
      throw new LeadValidationError('Ingresá un correo electrónico válido.');
    }
    if (!message) throw new LeadValidationError('Escribe tu mensaje.');
    const record: ContactLeadRecord = {
      id: newId('lead-contact'),
      type: 'contact',
      name,
      email,
      message,
      createdAt: new Date().toISOString(),
    };
    await runTx(db, 'leads', 'readwrite', async (tx) => {
      await requestToPromise(tx.objectStore('leads').add(record));
    });
    return record;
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
      if (!product || product.status !== 'publicado') {
        throw new Error('El producto no está disponible para la venta.');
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
      if (!product || product.status !== 'publicado') {
        throw new Error('El producto no está disponible para la venta.');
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
    return runTx(db, ['favorites', 'products'], 'readwrite', async (tx) => {
      const favorites = tx.objectStore('favorites');
      const id = ownerProductKey(ownerId, productId);
      const existing = (await requestToPromise(favorites.get(id))) as FavoriteRecord | undefined;
      if (existing) {
        await requestToPromise(favorites.delete(id));
        return false;
      }
      const product = (await requestToPromise(
        tx.objectStore('products').get(productId),
      )) as Product | undefined;
      if (!product || product.status !== 'publicado') {
        throw new Error('Solo puedes guardar en favoritos productos publicados.');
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
    leads: {
      addNewsletter: (email: string) => leadsRepository.addNewsletter(db, email),
      addContact: (input: ContactLeadInput) => leadsRepository.addContact(db, input),
    },
  };
}

export type BoundRepositories = ReturnType<typeof bindRepositories>;
