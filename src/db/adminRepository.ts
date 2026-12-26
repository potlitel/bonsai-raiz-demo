import {
  SEED_VERSION,
  seedArticles,
  seedCategories,
  seedContent,
  seedCoupon,
  seedProducts,
  seedReviews,
  seedSettings,
} from '../seed';
import {
  PRODUCT_STATUSES,
  SLUG_RE,
  isArticleStatus,
  isPlainObject,
  isProductStatus,
  isValidIsoDate,
  migrateArticleRecord,
  migrateProductRecord,
  validateArticleBlocksContent,
  validateArticleFields,
  validateBlocksStructure,
} from '../lib/editorial';
import { validateHomeContent } from '../lib/homeContent';
import { validateImageRef } from '../lib/media';
import type {
  Article,
  ArticleBlock,
  ArticleStatus,
  Category,
  CouponRecord,
  Difficulty,
  Product,
  ProductStatus,
} from '../types';
import { normalizeCouponCode } from './couponsRepository';
import { DB_VERSION, STORE_NAMES, requestToPromise, runTx, type StoreName } from './database';
import { collectMissingSeedUsers } from './seed';

const DIFFICULTIES: Difficulty[] = ['principiante', 'intermedio', 'avanzado'];
const COUPON_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{2,23}$/;

export class AdminError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AdminError';
    Object.setPrototypeOf(this, AdminError.prototype);
  }
}

function validateProductShape(product: Product): void {
  if (!product.name.trim()) throw new AdminError('Escribe el nombre del producto.');
  if (!SLUG_RE.test(product.slug)) {
    throw new AdminError(
      'El slug solo puede contener letras minúsculas, números y guiones.',
    );
  }
  if (!Number.isInteger(product.priceCents) || product.priceCents < 0) {
    throw new AdminError('Escribe un precio válido (mayor o igual a 0).');
  }
  if (
    product.compareAtCents !== undefined &&
    (!Number.isInteger(product.compareAtCents) || product.compareAtCents < 0)
  ) {
    throw new AdminError('Escribe un precio comparado válido o déjalo vacío.');
  }
  if (!Number.isInteger(product.stock) || product.stock < 0) {
    throw new AdminError('Escribe un stock entero mayor o igual a 0.');
  }
  if (!DIFFICULTIES.includes(product.difficulty)) {
    throw new AdminError('Elige una dificultad válida.');
  }
  if (!PRODUCT_STATUSES.includes(product.status)) {
    throw new AdminError('Elige un estado válido para el producto.');
  }
  if (!product.images || product.images.length === 0 || product.images.some((i) => !i.trim())) {
    throw new AdminError('Agrega al menos una imagen (URL) para el producto.');
  }
  for (const image of product.images) {
    const imageError = validateImageRef(image);
    if (imageError) throw new AdminError(imageError);
  }
}

function validateCategoryShape(category: Category): void {
  if (!category.name.trim()) throw new AdminError('Escribe el nombre de la categoría.');
  if (!SLUG_RE.test(category.slug)) {
    throw new AdminError(
      'El slug solo puede contener letras minúsculas, números y guiones.',
    );
  }
  if (!category.description.trim()) {
    throw new AdminError('Escribe una descripción para la categoría.');
  }
  if (!category.image.trim()) {
    throw new AdminError('Elige una imagen para la categoría.');
  }
  const imageError = validateImageRef(category.image);
  if (imageError) throw new AdminError(imageError);
  if (!Number.isInteger(category.order) || category.order < 0) {
    throw new AdminError('Escribe un orden entero mayor o igual a 0.');
  }
}

function validateCouponCode(code: string): string {
  const normalized = normalizeCouponCode(code);
  if (!COUPON_CODE_RE.test(normalized)) {
    throw new AdminError(
      'El código debe tener entre 3 y 24 caracteres y usar solo letras mayúsculas, números, guiones o guiones bajos, empezando por letra o número.',
    );
  }
  return normalized;
}

function validateCouponValue(value: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    throw new AdminError('Escribe un descuento entero entre 1 y 100.');
  }
  return value;
}

function cleanArticleBlocks(blocks: ArticleBlock[]): ArticleBlock[] {
  return blocks.map((block) =>
    block.type === 'list'
      ? { type: 'list', items: [...(block.items ?? [])] }
      : { type: block.type, text: block.text ?? '' },
  );
}

function firstArticleFieldError(article: Article, requirePublishFields: boolean): string | null {
  const errors = validateArticleFields(article, { requirePublishFields });
  for (const value of Object.values(errors)) {
    if (value) return value;
  }
  const structureError = validateBlocksStructure(article.body);
  if (structureError) return structureError;
  if (article.image.trim()) {
    const imageError = validateImageRef(article.image.trim());
    if (imageError) return imageError;
  }
  return null;
}

function assertArticleValid(article: Article, requirePublishFields: boolean): void {
  const error = firstArticleFieldError(article, requirePublishFields);
  if (error) throw new AdminError(error);
}

export const adminRepository = {
  /**
   * Crea o actualiza un producto validando slug único, categoría existente
   * y campos obligatorios. Un producto nuevo siempre nace como `borrador`;
   * editar conserva estado y `createdAt` y actualiza `updatedAt`.
   */
  async saveProduct(db: IDBDatabase, product: Product): Promise<Product> {
    validateProductShape(product);
    return runTx<Product>(db, ['products', 'categories'], 'readwrite', async (tx) => {
      const products = tx.objectStore('products');
      const categories = tx.objectStore('categories');

      const category = (await requestToPromise(categories.get(product.categoryId))) as
        | unknown
        | undefined;
      if (category === undefined) {
        throw new AdminError('La categoría elegida no existe.');
      }

      const bySlug = (await requestToPromise(products.index('slug').get(product.slug))) as
        | Product
        | undefined;
      if (bySlug && bySlug.id !== product.id) {
        throw new AdminError('Ese slug ya está en uso. Elige otro.');
      }

      const now = new Date().toISOString();
      if (product.id) {
        const existing = (await requestToPromise(products.get(product.id))) as
          | Product
          | undefined;
        if (!existing) {
          throw new AdminError('El producto ya no existe. Recargá la lista.');
        }
        const saved: Product = {
          ...product,
          id: existing.id,
          status: existing.status,
          createdAt: existing.createdAt,
          updatedAt: now,
        };
        await requestToPromise(products.put(saved));
        return saved;
      }

      const saved: Product = {
        ...product,
        id: newProductId(),
        status: 'borrador',
        createdAt: now,
        updatedAt: now,
      };
      await requestToPromise(products.put(saved));
      return saved;
    });
  },

  /** Cambia el estado editorial entre borrador, publicado y archivado. */
  async transitionProductStatus(
    db: IDBDatabase,
    productId: string,
    nextStatus: ProductStatus,
  ): Promise<Product> {
    if (!isProductStatus(nextStatus)) {
      throw new AdminError('Elige un estado válido para el producto.');
    }
    return runTx<Product>(db, ['products'], 'readwrite', async (tx) => {
      const products = tx.objectStore('products');
      const existing = (await requestToPromise(products.get(productId))) as
        | Product
        | undefined;
      if (!existing) {
        throw new AdminError('El producto ya no existe. Recargá la lista.');
      }
      if (existing.status === nextStatus) {
        throw new AdminError(
          `El producto ya está en estado “${nextStatus}”.`,
        );
      }
      const saved: Product = {
        ...existing,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };
      await requestToPromise(products.put(saved));
      return saved;
    });
  },

  /**
   * Duplica un producto como borrador con nuevo id, fechas, nombre de copia
   * y primer slug libre `${slug}-copia`, `${slug}-copia-2`, etc.
   */
  async duplicateProduct(db: IDBDatabase, productId: string): Promise<Product> {
    return runTx<Product>(db, ['products'], 'readwrite', async (tx) => {
      const products = tx.objectStore('products');
      const all = (await requestToPromise(products.getAll())) as Product[];
      const original = all.find((product) => product.id === productId);
      if (!original) {
        throw new AdminError('El producto original ya no existe.');
      }

      const slugs = new Set(all.map((product) => product.slug));
      const slugBase = `${original.slug}-copia`;
      let slug = slugBase;
      let slugSuffix = 2;
      while (slugs.has(slug)) {
        slug = `${slugBase}-${slugSuffix}`;
        slugSuffix += 1;
      }

      const names = new Set(all.map((product) => product.name));
      const nameBase =
        original.name.replace(/\s+\(copia(?:\s+\d+)?\)$/i, '').trim() || original.name;
      let name = `${nameBase} (copia)`;
      let nameSuffix = 2;
      while (names.has(name)) {
        name = `${nameBase} (copia ${nameSuffix})`;
        nameSuffix += 1;
      }

      const ids = new Set(all.map((product) => product.id));
      let id = newProductId();
      while (ids.has(id)) id = newProductId();

      const now = new Date().toISOString();
      const copy: Product = {
        ...original,
        id,
        slug,
        name,
        status: 'borrador',
        createdAt: now,
        updatedAt: now,
      };
      await requestToPromise(products.put(copy));
      return copy;
    });
  },

  /** Edición rápida de stock: entero ≥ 0, actualiza `updatedAt`. */
  async setProductStock(
    db: IDBDatabase,
    productId: string,
    stock: number,
  ): Promise<Product> {
    if (!Number.isInteger(stock) || stock < 0) {
      throw new AdminError('Escribe un stock entero mayor o igual a 0.');
    }
    return runTx<Product>(db, ['products'], 'readwrite', async (tx) => {
      const products = tx.objectStore('products');
      const existing = (await requestToPromise(products.get(productId))) as
        | Product
        | undefined;
      if (!existing) {
        throw new AdminError('El producto ya no existe. Recargá la lista.');
      }
      const saved: Product = {
        ...existing,
        stock,
        updatedAt: new Date().toISOString(),
      };
      await requestToPromise(products.put(saved));
      return saved;
    });
  },

  /** Borra el producto y limpia carrito/favoritos que lo referencian. Los pedidos no se tocan. */
  async deleteProduct(db: IDBDatabase, productId: string): Promise<void> {
    await runTx(
      db,
      ['products', 'cartItems', 'favorites'],
      'readwrite',
      async (tx) => {
        const products = tx.objectStore('products');
        const cart = tx.objectStore('cartItems');
        const favorites = tx.objectStore('favorites');
        const existing = await requestToPromise(products.get(productId));
        if (existing === undefined) {
          throw new AdminError('El producto ya no existe. Recargá la lista.');
        }
        await requestToPromise(products.delete(productId));
        const cartItems = (await requestToPromise(cart.getAll())) as { id: string; productId: string }[];
        for (const item of cartItems) {
          if (item.productId === productId) await requestToPromise(cart.delete(item.id));
        }
        const favoriteRecords = (await requestToPromise(favorites.getAll())) as {
          id: string;
          productId: string;
        }[];
        for (const favorite of favoriteRecords) {
          if (favorite.productId === productId) {
            await requestToPromise(favorites.delete(favorite.id));
          }
        }
      },
    );
  },

  /** Crea o actualiza una categoría con slug único y validaciones en español. */
  async saveCategory(db: IDBDatabase, category: Category): Promise<Category> {
    validateCategoryShape(category);
    return runTx<Category>(db, ['categories'], 'readwrite', async (tx) => {
      const categories = tx.objectStore('categories');
      const bySlug = (await requestToPromise(categories.index('slug').get(category.slug))) as
        | Category
        | undefined;
      if (bySlug && bySlug.id !== category.id) {
        throw new AdminError('Ese slug ya está en uso. Elige otro.');
      }
      const saved: Category = {
        id: category.id || newCategoryId(),
        slug: category.slug,
        name: category.name.trim(),
        description: category.description.trim(),
        image: category.image.trim(),
        order: category.order,
      };
      await requestToPromise(categories.put(saved));
      return saved;
    });
  },

  /**
   * Bloquea la eliminación si cualquier producto (en cualquier estado)
   * referencia la categoría, indicando el conteo de dependientes.
   */
  async deleteCategory(db: IDBDatabase, categoryId: string): Promise<void> {
    await runTx(db, ['categories', 'products'], 'readwrite', async (tx) => {
      const categories = tx.objectStore('categories');
      const products = tx.objectStore('products');
      const existing = (await requestToPromise(categories.get(categoryId))) as
        | Category
        | undefined;
      if (!existing) {
        throw new AdminError('La categoría ya no existe. Recargá la lista.');
      }
      const dependents = (await requestToPromise(
        products.index('categoryId').count(categoryId),
      )) as number;
      if (dependents > 0) {
        throw new AdminError(
          `No se puede eliminar “${existing.name}”: ${dependents} ${
            dependents === 1 ? 'producto depende' : 'productos dependen'
          } de esta categoría (incluidos borradores y archivados). Reasigná o eliminá esos productos antes de borrar.`,
        );
      }
      await requestToPromise(categories.delete(categoryId));
    });
  },

  /** Persiste un nuevo orden normalizado 0..n-1 para todas las categorías. */
  async reorderCategories(db: IDBDatabase, orderedIds: string[]): Promise<void> {
    await runTx(db, ['categories'], 'readwrite', async (tx) => {
      const categories = tx.objectStore('categories');
      const all = (await requestToPromise(categories.getAll())) as Category[];
      const unique = new Set(orderedIds);
      if (
        orderedIds.length !== all.length ||
        unique.size !== orderedIds.length ||
        !all.every((category) => unique.has(category.id))
      ) {
        throw new AdminError(
          'El orden enviado no coincide con las categorías actuales. Recargá e intentá nuevamente.',
        );
      }
      const byId = new Map(all.map((category) => [category.id, category]));
      for (let index = 0; index < orderedIds.length; index += 1) {
        const category = byId.get(orderedIds[index]);
        if (!category) continue;
        if (category.order !== index) {
          await requestToPromise(categories.put({ ...category, order: index }));
        }
      }
    });
  },

  /**
   * Crea un cupón porcentual con código normalizado (trim + mayúsculas),
   * validado contra `^[A-Z0-9][A-Z0-9_-]{2,23}$` y único en el store.
   */
  async createCoupon(
    db: IDBDatabase,
    input: { code: string; value: number; active: boolean },
  ): Promise<CouponRecord> {
    const code = validateCouponCode(input.code);
    const value = validateCouponValue(input.value);
    if (typeof input.active !== 'boolean') {
      throw new AdminError('Elige si el cupón estará activo o inactivo.');
    }
    return runTx<CouponRecord>(db, ['coupons'], 'readwrite', async (tx) => {
      const coupons = tx.objectStore('coupons');
      const existing = (await requestToPromise(coupons.get(code))) as
        | CouponRecord
        | undefined;
      if (existing) {
        throw new AdminError('Ya existe un cupón con ese código. Elige otro.');
      }
      const saved: CouponRecord = {
        code,
        type: 'percent',
        value,
        active: input.active,
      };
      await requestToPromise(coupons.put(saved));
      return saved;
    });
  },

  /** Edita solo el porcentaje; el código es inmutable tras la creación. */
  async updateCouponValue(
    db: IDBDatabase,
    code: string,
    value: number,
  ): Promise<CouponRecord> {
    const normalized = normalizeCouponCode(code);
    const validated = validateCouponValue(value);
    return runTx<CouponRecord>(db, ['coupons'], 'readwrite', async (tx) => {
      const coupons = tx.objectStore('coupons');
      const existing = (await requestToPromise(coupons.get(normalized))) as
        | CouponRecord
        | undefined;
      if (!existing) {
        throw new AdminError('El cupón ya no existe. Recargá la lista.');
      }
      const saved: CouponRecord = { ...existing, value: validated };
      await requestToPromise(coupons.put(saved));
      return saved;
    });
  },

  /** Activa o desactiva un cupón existente sin alterar su código ni valor. */
  async setCouponActive(
    db: IDBDatabase,
    code: string,
    active: boolean,
  ): Promise<CouponRecord> {
    const normalized = normalizeCouponCode(code);
    return runTx<CouponRecord>(db, ['coupons'], 'readwrite', async (tx) => {
      const coupons = tx.objectStore('coupons');
      const existing = (await requestToPromise(coupons.get(normalized))) as
        | CouponRecord
        | undefined;
      if (!existing) {
        throw new AdminError('El cupón ya no existe. Recargá la lista.');
      }
      const saved: CouponRecord = { ...existing, active };
      await requestToPromise(coupons.put(saved));
      return saved;
    });
  },

  /** Elimina el cupón; los pedidos históricos conservan su snapshot. */
  async deleteCoupon(db: IDBDatabase, code: string): Promise<void> {
    const normalized = normalizeCouponCode(code);
    await runTx(db, ['coupons'], 'readwrite', async (tx) => {
      const coupons = tx.objectStore('coupons');
      const existing = (await requestToPromise(coupons.get(normalized))) as
        | CouponRecord
        | undefined;
      if (!existing) {
        throw new AdminError('El cupón ya no existe. Recargá la lista.');
      }
      await requestToPromise(coupons.delete(normalized));
    });
  },

  /**
   * Guarda una guía como borrador (las nuevas siempre nacen en `borrador`)
   * o actualiza su contenido conservando el estado. Un borrador solo exige
   * título y slug único; editar una guía publicada revalida todos los campos
   * de publicación. Conserva `createdAt` y `publishedAt` y actualiza `updatedAt`.
   */
  async saveArticle(db: IDBDatabase, article: Article): Promise<Article> {
    const structureError = validateBlocksStructure(article.body);
    if (structureError) throw new AdminError(structureError);
    if (article.featured !== 0 && article.featured !== 1) {
      throw new AdminError('El campo destacado debe ser 0 o 1.');
    }
    return runTx<Article>(db, ['articles'], 'readwrite', async (tx) => {
      const articles = tx.objectStore('articles');
      let existing: Article | undefined;
      if (article.id) {
        existing = (await requestToPromise(articles.get(article.id))) as
          | Article
          | undefined;
        if (!existing) {
          throw new AdminError('La guía ya no existe. Recargá la lista.');
        }
      }
      const status: ArticleStatus = existing ? existing.status : 'borrador';
      const now = new Date().toISOString();
      const normalized: Article = {
        id: existing?.id ?? newArticleId(),
        slug: article.slug,
        title: article.title.trim(),
        excerpt: article.excerpt.trim(),
        image: article.image.trim(),
        category: article.category.trim(),
        author: article.author.trim(),
        readTime: article.readTime?.trim() || undefined,
        featured: article.featured,
        body: cleanArticleBlocks(article.body),
        status,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        publishedAt: existing?.publishedAt ?? null,
      };
      assertArticleValid(normalized, status === 'publicado');
      const bySlug = (await requestToPromise(
        articles.index('slug').get(normalized.slug),
      )) as Article | undefined;
      if (bySlug && bySlug.id !== normalized.id) {
        throw new AdminError('Ese slug ya está en uso. Elige otro.');
      }
      await requestToPromise(articles.put(normalized));
      return normalized;
    });
  },

  /**
   * Publica una guía existente revalidando extracto, imagen, categoría,
   * autor, tiempo de lectura y bloques. Asigna `publishedAt` en la primera
   * publicación y conserva la fecha original al republicar.
   */
  async publishArticle(db: IDBDatabase, articleId: string): Promise<Article> {
    return runTx<Article>(db, ['articles'], 'readwrite', async (tx) => {
      const articles = tx.objectStore('articles');
      const existing = (await requestToPromise(articles.get(articleId))) as
        | Article
        | undefined;
      if (!existing) {
        throw new AdminError('La guía ya no existe. Recargá la lista.');
      }
      assertArticleValid(existing, true);
      const now = new Date().toISOString();
      const saved: Article = {
        ...existing,
        status: 'publicado',
        publishedAt: existing.publishedAt ?? now,
        updatedAt: now,
      };
      await requestToPromise(articles.put(saved));
      return saved;
    });
  },

  /** Pasa una guía a borrador conservando su contenido y `publishedAt`. */
  async unpublishArticle(db: IDBDatabase, articleId: string): Promise<Article> {
    return runTx<Article>(db, ['articles'], 'readwrite', async (tx) => {
      const articles = tx.objectStore('articles');
      const existing = (await requestToPromise(articles.get(articleId))) as
        | Article
        | undefined;
      if (!existing) {
        throw new AdminError('La guía ya no existe. Recargá la lista.');
      }
      const saved: Article = {
        ...existing,
        status: 'borrador',
        updatedAt: new Date().toISOString(),
      };
      await requestToPromise(articles.put(saved));
      return saved;
    });
  },

  /** Elimina una guía; no afecta otros contenidos ni pedidos. */
  async deleteArticle(db: IDBDatabase, articleId: string): Promise<void> {
    await runTx(db, ['articles'], 'readwrite', async (tx) => {
      const articles = tx.objectStore('articles');
      const existing = await requestToPromise(articles.get(articleId));
      if (existing === undefined) {
        throw new AdminError('La guía ya no existe. Recargá la lista.');
      }
      await requestToPromise(articles.delete(articleId));
    });
  },
};

function newProductId(): string {
  if (typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto) {
    return `prod-${globalThis.crypto.randomUUID()}`;
  }
  return `prod-${Date.now()}`;
}

function newCategoryId(): string {
  if (typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto) {
    return `cat-${globalThis.crypto.randomUUID()}`;
  }
  return `cat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function newArticleId(): string {
  if (typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto) {
    return `art-${globalThis.crypto.randomUUID()}`;
  }
  return `art-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Restaura el seed (productos, categorías, artículos, reseñas, cupón,
 * settings y content), elimina productos no-seed y conserva usuarios,
 * pedidos, orderCounter, leads y sesión. Sanea carrito/favoritos huérfanos.
 */
export async function resetSeed(db: IDBDatabase): Promise<void> {
  const missingUsers = await collectMissingSeedUsers(db);
  const seedProductIds = new Set(seedProducts.map((product) => product.id));

  await runTx(
    db,
    [
      'products',
      'categories',
      'articles',
      'reviews',
      'coupons',
      'users',
      'cartItems',
      'favorites',
      'meta',
    ],
    'readwrite',
    async (tx) => {
      const products = tx.objectStore('products');
      const categories = tx.objectStore('categories');
      const articles = tx.objectStore('articles');
      const reviews = tx.objectStore('reviews');
      const coupons = tx.objectStore('coupons');
      const users = tx.objectStore('users');
      const cart = tx.objectStore('cartItems');
      const favorites = tx.objectStore('favorites');
      const meta = tx.objectStore('meta');

      await requestToPromise(products.clear());
      for (const product of seedProducts) await requestToPromise(products.put(product));

      await requestToPromise(categories.clear());
      for (const category of seedCategories) await requestToPromise(categories.put(category));

      await requestToPromise(articles.clear());
      for (const article of seedArticles) await requestToPromise(articles.put(article));

      await requestToPromise(reviews.clear());
      for (const review of seedReviews) await requestToPromise(reviews.put(review));

      await requestToPromise(coupons.clear());
      await requestToPromise(coupons.put(seedCoupon));

      for (const user of missingUsers) await requestToPromise(users.put(user));

      const cartItems = (await requestToPromise(cart.getAll())) as { id: string; productId: string }[];
      for (const item of cartItems) {
        if (!seedProductIds.has(item.productId)) await requestToPromise(cart.delete(item.id));
      }
      const favoriteRecords = (await requestToPromise(favorites.getAll())) as {
        id: string;
        productId: string;
      }[];
      for (const favorite of favoriteRecords) {
        if (!seedProductIds.has(favorite.productId)) {
          await requestToPromise(favorites.delete(favorite.id));
        }
      }

      await requestToPromise(meta.put({ key: 'seedVersion', value: SEED_VERSION }));
      await requestToPromise(meta.put({ key: 'settings', value: seedSettings }));
      await requestToPromise(meta.put({ key: 'content', value: seedContent }));
      const counter = (await requestToPromise(meta.get('orderCounter'))) as
        | { key: string; value: unknown }
        | undefined;
      if (counter === undefined) {
        await requestToPromise(meta.put({ key: 'orderCounter', value: 0 }));
      }
    },
  );
}

/* ------------------------------------------------------------------ */
/* Export / Import JSON                                                */
/* ------------------------------------------------------------------ */

export const BACKUP_APP = 'bonsai-demo';
export const BACKUP_SCHEMA_VERSION = 2;
export const BACKUP_STORES: StoreName[] = [...STORE_NAMES];

export interface BackupFile {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  stores: Record<string, unknown[]>;
}

const PRIMARY_KEYS: Record<StoreName, string> = {
  products: 'id',
  categories: 'id',
  users: 'id',
  cartItems: 'id',
  favorites: 'id',
  orders: 'id',
  reviews: 'id',
  articles: 'id',
  coupons: 'code',
  leads: 'id',
  meta: 'key',
};

function fail(message: string): never {
  throw new AdminError(message);
}

function validateStoresStructure(input: unknown): Record<StoreName, Record<string, unknown>[]> {
  if (!isPlainObject(input)) {
    fail('El respaldo no contiene la sección de datos (stores).');
  }
  const stores = {} as Record<StoreName, Record<string, unknown>[]>;
  for (const storeName of BACKUP_STORES) {
    const rawRecords = input[storeName];
    if (!Array.isArray(rawRecords)) {
      fail(`El respaldo no contiene el almacén “${storeName}”.`);
    }
    const records = rawRecords.filter(
      (record) =>
        !(storeName === 'meta' && isPlainObject(record) && record.key === 'session'),
    );
    const keyField = PRIMARY_KEYS[storeName];
    const seen = new Set<string>();
    const validRecords: Record<string, unknown>[] = [];
    records.forEach((record, index) => {
      if (!isPlainObject(record)) {
        fail(`El almacén “${storeName}” contiene un registro inválido (posición ${index + 1}).`);
      }
      const key = record[keyField];
      if (typeof key !== 'string' || !key.trim()) {
        fail(
          `Un registro de “${storeName}” no tiene su clave (${keyField}). El archivo está incompleto o corrupto.`,
        );
      }
      if (seen.has(key)) {
        fail(`La clave “${key}” está duplicada en el almacén “${storeName}”.`);
      }
      seen.add(key);
      validRecords.push(record);
    });
    stores[storeName] = validRecords;
  }
  return stores;
}

function validateCategoriesV2(records: Record<string, unknown>[]): Set<string> {
  const ids = new Set<string>();
  const slugs = new Set<string>();
  for (const category of records) {
    const label = `La categoría “${String(category.slug ?? category.id ?? '')}”`;
    const id = String(category.id);
    if (!isPlainObject(category)) fail('El almacén “categories” contiene un registro inválido.');
    if (ids.has(id)) fail(`Id de categoría duplicado: “${id}”.`);
    ids.add(id);
    if (typeof category.slug !== 'string' || !SLUG_RE.test(category.slug)) {
      fail(`${label}: el slug solo puede contener letras minúsculas, números y guiones.`);
    }
    if (slugs.has(category.slug)) {
      fail(`Slug de categoría duplicado: “${category.slug}”.`);
    }
    slugs.add(category.slug);
    if (typeof category.name !== 'string' || !category.name.trim()) {
      fail(`${label}: falta el nombre.`);
    }
    if (typeof category.description !== 'string') {
      fail(`${label}: la descripción debe ser texto.`);
    }
    if (typeof category.image !== 'string' || !category.image.trim()) {
      fail(`${label}: falta la imagen.`);
    }
    const imageError = validateImageRef(category.image);
    if (imageError) {
      fail(`${label}: imagen no permitida (${imageError})`);
    }
    if (!Number.isInteger(category.order) || (category.order as number) < 0) {
      fail(`${label}: el orden debe ser un entero mayor o igual a 0.`);
    }
  }
  return ids;
}

function validateProductsV2(
  records: Record<string, unknown>[],
  categoryIds: Set<string>,
): void {
  const slugs = new Set<string>();
  for (const product of records) {
    const label = `El producto “${String(product.name ?? product.slug ?? product.id ?? '')}”`;
    if (typeof product.slug !== 'string' || !SLUG_RE.test(product.slug)) {
      fail(`${label}: el slug solo puede contener letras minúsculas, números y guiones.`);
    }
    if (slugs.has(product.slug)) {
      fail(`Slug de producto duplicado: “${product.slug}”.`);
    }
    slugs.add(product.slug);
    if (typeof product.name !== 'string' || !product.name.trim()) {
      fail(`${label}: falta el nombre.`);
    }
    if (typeof product.categoryId !== 'string' || !categoryIds.has(product.categoryId)) {
      fail(
        `${label}: referencia una categoría inexistente (${String(product.categoryId)}).`,
      );
    }
    if (!isProductStatus(product.status)) {
      fail(`${label}: estado editorial inválido (${String(product.status)}).`);
    }
    if (!isValidIsoDate(product.createdAt)) {
      fail(`${label}: la fecha createdAt no es válida.`);
    }
    if (!isValidIsoDate(product.updatedAt)) {
      fail(`${label}: falta una fecha updatedAt válida.`);
    }
    if (typeof product.species !== 'string') fail(`${label}: la especie debe ser texto.`);
    if (typeof product.pot !== 'string') fail(`${label}: la maceta debe ser texto.`);
    if (typeof product.description !== 'string') {
      fail(`${label}: la descripción debe ser texto.`);
    }
    if (!Array.isArray(product.badges) || product.badges.some((b) => typeof b !== 'string')) {
      fail(`${label}: las etiquetas deben ser una lista de textos.`);
    }
    if (!DIFFICULTIES.includes(product.difficulty as Difficulty)) {
      fail(`${label}: la dificultad no es válida.`);
    }
    if (!Number.isInteger(product.priceCents) || (product.priceCents as number) < 0) {
      fail(`${label}: el precio debe ser un entero mayor o igual a 0.`);
    }
    if (
      product.compareAtCents !== undefined &&
      (!Number.isInteger(product.compareAtCents) || (product.compareAtCents as number) < 0)
    ) {
      fail(`${label}: el precio comparado no es válido.`);
    }
    if (!Number.isInteger(product.stock) || (product.stock as number) < 0) {
      fail(`${label}: el stock debe ser un entero mayor o igual a 0.`);
    }
    if (
      typeof product.ageYears !== 'number' ||
      !Number.isFinite(product.ageYears) ||
      product.ageYears < 0
    ) {
      fail(`${label}: la edad no es válida.`);
    }
    if (
      typeof product.heightCm !== 'number' ||
      !Number.isFinite(product.heightCm) ||
      product.heightCm < 0
    ) {
      fail(`${label}: la altura no es válida.`);
    }
    if (product.featured !== 0 && product.featured !== 1) {
      fail(`${label}: el campo destacado debe ser 0 o 1.`);
    }
    if (
      product.rating !== undefined &&
      (typeof product.rating !== 'number' || !Number.isFinite(product.rating))
    ) {
      fail(`${label}: la valoración no es válida.`);
    }
    if (product.care !== undefined && typeof product.care !== 'string') {
      fail(`${label}: los cuidados deben ser texto.`);
    }
    if (!Array.isArray(product.images) || product.images.length === 0) {
      fail(`${label}: debe tener al menos una imagen.`);
    }
    for (const image of product.images) {
      if (typeof image !== 'string' || !image.trim()) {
        fail(`${label}: contiene una imagen vacía.`);
      }
      const imageError = validateImageRef(image);
      if (imageError) {
        fail(`${label}: imagen no permitida (${imageError})`);
      }
    }
  }
}

function validateArticlesV2(records: Record<string, unknown>[]): void {
  const slugs = new Set<string>();
  for (const article of records) {
    const label = `La guía “${String(article.title ?? article.slug ?? article.id ?? '')}”`;
    if (typeof article.title !== 'string' || !article.title.trim()) {
      fail(`${label}: falta el título.`);
    }
    if (typeof article.slug !== 'string' || !SLUG_RE.test(article.slug)) {
      fail(`${label}: el slug solo puede contener letras minúsculas, números y guiones.`);
    }
    if (slugs.has(article.slug)) {
      fail(`Slug de guía duplicado: “${article.slug}”.`);
    }
    slugs.add(article.slug);
    if (!isArticleStatus(article.status)) {
      fail(`${label}: estado editorial inválido (${String(article.status)}).`);
    }
    if (!isValidIsoDate(article.createdAt)) {
      fail(`${label}: la fecha createdAt no es válida.`);
    }
    if (!isValidIsoDate(article.updatedAt)) {
      fail(`${label}: falta una fecha updatedAt válida.`);
    }
    if (!('publishedAt' in article)) {
      fail(`${label}: falta el campo publishedAt (usa null si es borrador).`);
    }
    if (article.publishedAt !== null && !isValidIsoDate(article.publishedAt)) {
      fail(`${label}: la fecha publishedAt no es válida.`);
    }
    if (article.featured !== 0 && article.featured !== 1) {
      fail(`${label}: el campo destacado debe ser 0 o 1.`);
    }
    for (const field of ['excerpt', 'image', 'category', 'author'] as const) {
      if (typeof article[field] !== 'string') {
        fail(`${label}: el campo ${field} debe ser texto.`);
      }
    }
    if (article.readTime !== undefined && typeof article.readTime !== 'string') {
      fail(`${label}: el tiempo de lectura debe ser texto.`);
    }
    const image = article.image as string;
    if (image.trim()) {
      const imageError = validateImageRef(image);
      if (imageError) fail(`${label}: imagen no permitida (${imageError})`);
    }
    const structureError = validateBlocksStructure(article.body);
    if (structureError) fail(`${label}: ${structureError}`);
    if (article.status === 'publicado') {
      if (!image.trim()) fail(`${label}: una guía publicada necesita una imagen.`);
      if (article.publishedAt === null) {
        fail(`${label}: una guía publicada necesita fecha publishedAt.`);
      }
      if (!(article.excerpt as string).trim()) {
        fail(`${label}: una guía publicada necesita extracto.`);
      }
      if (!(article.category as string).trim()) {
        fail(`${label}: una guía publicada necesita categoría.`);
      }
      if (!(article.author as string).trim()) {
        fail(`${label}: una guía publicada necesita autor.`);
      }
      if (!article.readTime || !(article.readTime as string).trim()) {
        fail(`${label}: una guía publicada necesita tiempo de lectura.`);
      }
      const blockErrors = validateArticleBlocksContent(
        article.body as NonNullable<Parameters<typeof validateArticleBlocksContent>[0]>,
      );
      if (blockErrors.length > 0) {
        fail(`${label}: ${blockErrors[0]}`);
      }
    }
  }
}

function validateCouponsV2(records: Record<string, unknown>[]): void {
  for (const coupon of records) {
    const code = coupon.code;
    if (typeof code !== 'string' || !COUPON_CODE_RE.test(code)) {
      fail(
        `Cupón inválido (${String(code)}): el código debe tener entre 3 y 24 caracteres en mayúsculas, números, guiones bajos o medios.`,
      );
    }
    if (coupon.type !== 'percent') {
      fail(`Cupón “${code}”: solo se admite el tipo porcentual.`);
    }
    if (
      !Number.isInteger(coupon.value) ||
      (coupon.value as number) < 1 ||
      (coupon.value as number) > 100
    ) {
      fail(`Cupón “${code}”: el valor debe ser un entero entre 1 y 100.`);
    }
    if (typeof coupon.active !== 'boolean') {
      fail(`Cupón “${code}”: el estado activo debe ser booleano.`);
    }
  }
}

function validateMetaV2(records: Record<string, unknown>[]): void {
  for (const record of records) {
    if (record.key === 'content') {
      const errors = validateHomeContent(record.value);
      const entries = Object.entries(errors);
      if (entries.length > 0) {
        const [path, message] = entries[0];
        fail(`El contenido de la Home (meta.content) no es válido en ${path}: ${message}`);
      }
    }
  }
}

function validateStoresV2(stores: Record<StoreName, Record<string, unknown>[]>): void {
  const categoryIds = validateCategoriesV2(stores.categories);
  validateProductsV2(stores.products, categoryIds);
  validateArticlesV2(stores.articles);
  validateCouponsV2(stores.coupons);
  validateMetaV2(stores.meta);
}

/** Valida estructura y versión sin tocar la base. Devuelve el backup normalizado a v2. */
export function validateBackup(data: unknown): BackupFile {
  if (!isPlainObject(data)) {
    fail('El archivo no es un respaldo válido: se esperaba un objeto JSON.');
  }
  if (data.app !== BACKUP_APP) {
    fail('El archivo no corresponde a esta aplicación (app inválido).');
  }
  const version = data.schemaVersion;
  if (typeof version !== 'number' || (version !== 1 && version !== 2)) {
    fail(
      `Versión de esquema incompatible: se admite la versión 1 o 2 y el archivo trae ${String(version)}.`,
    );
  }
  const stores = validateStoresStructure(data.stores);

  if (version === 1) {
    try {
      stores.products = stores.products.map((record) =>
        migrateProductRecord(record) as unknown as Record<string, unknown>,
      );
      stores.articles = stores.articles.map((record) =>
        migrateArticleRecord(record) as unknown as Record<string, unknown>,
      );
    } catch (error) {
      fail(
        error instanceof Error
          ? `No se pudo normalizar el respaldo v1: ${error.message}`
          : 'No se pudo normalizar el respaldo v1.',
      );
    }
  }

  validateStoresV2(stores);
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
    stores,
  };
}

function findForbiddenPayload(value: unknown, path: string): string | null {
  if (typeof value === 'string') {
    const lower = value.trim().toLocaleLowerCase('es');
    if (lower.startsWith('data:') || lower.startsWith('blob:') || lower.startsWith('javascript:')) {
      return path;
    }
    return null;
  }
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      const found = findForbiddenPayload(value[index], `${path}[${index}]`);
      if (found) return found;
    }
    return null;
  }
  if (isPlainObject(value)) {
    for (const [key, entry] of Object.entries(value)) {
      const found = findForbiddenPayload(entry, path ? `${path}.${key}` : key);
      if (found) return found;
    }
  }
  return null;
}

export async function exportBackup(db: IDBDatabase): Promise<BackupFile> {
  const stores: Record<string, unknown[]> = {};
  for (const storeName of BACKUP_STORES) {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    const records = (await requestToPromise(request)) as unknown[];
    stores[storeName] =
      storeName === 'meta'
        ? records.filter(
            (record) => !(isPlainObject(record) && record.key === 'session'),
          )
        : records;
  }
  for (const storeName of BACKUP_STORES) {
    const found = findForbiddenPayload(stores[storeName], storeName);
    if (found) {
      fail(
        `No se puede exportar el respaldo: ${found} contiene una imagen binaria o URL no permitida.`,
      );
    }
  }
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    stores,
  };
}

export function downloadBackup(backup: BackupFile): void {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `bonsai-store-export-${stamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Reemplaza todos los stores de datos por los del respaldo en una única
 * transacción. Acepta respaldos v1 (normalizados a v2 en memoria) y v2.
 * La sesión actual NO se importa: se conserva la clave `meta.session`
 * existente (si el usuario ya no existe, el caller cierra sesión).
 */
export async function importBackup(db: IDBDatabase, data: unknown): Promise<BackupFile> {
  const backup = validateBackup(data);
  try {
    await runTx(db, BACKUP_STORES, 'readwrite', async (tx) => {
      const existingSession = (await requestToPromise(tx.objectStore('meta').get('session'))) as
        | { key: string; value: unknown }
        | undefined;
      for (const storeName of BACKUP_STORES) {
        const store = tx.objectStore(storeName);
        await requestToPromise(store.clear());
        for (const record of backup.stores[storeName]) {
          await requestToPromise(store.put(record));
        }
      }
      if (existingSession !== undefined) {
        await requestToPromise(tx.objectStore('meta').put(existingSession));
      }
    });
  } catch (error) {
    if (error instanceof AdminError) throw error;
    throw new AdminError(
      'No se pudo importar el respaldo: la escritura falló y la transacción se revirtió sin aplicar cambios.',
    );
  }
  return backup;
}

export { DB_VERSION };
export type { ProductStatus };
