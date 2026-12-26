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
import type { Difficulty, Product } from '../types';
import { DB_VERSION, STORE_NAMES, requestToPromise, runTx, type StoreName } from './database';
import { collectMissingSeedUsers } from './seed';

const DIFFICULTIES: Difficulty[] = ['principiante', 'intermedio', 'avanzado'];
const SLUG_RE = /^[a-z0-9-]+$/;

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
  if (!product.images || product.images.length === 0 || product.images.some((i) => !i.trim())) {
    throw new AdminError('Agrega al menos una imagen (URL) para el producto.');
  }
}

export const adminRepository = {
  /**
   * Crea o actualiza un producto validando slug único, categoría existente
   * y campos obligatorios. `product.id` vacío crea un id nuevo.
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

      const isNew = !product.id;
      const saved: Product = {
        ...product,
        id: isNew ? newProductId() : product.id,
        createdAt: product.createdAt || new Date().toISOString(),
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
};

function newProductId(): string {
  if (typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto) {
    return `prod-${globalThis.crypto.randomUUID()}`;
  }
  return `prod-${Date.now()}`;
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

export interface BackupFile {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  stores: Record<string, unknown[]>;
}

const BACKUP_STORES: StoreName[] = [...STORE_NAMES];

const PRIMARY_KEYS: Partial<Record<StoreName, string>> = {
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

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Valida estructura y versión sin tocar la base. Devuelve el backup saneado. */
export function validateBackup(data: unknown): BackupFile {
  if (!isPlainObject(data)) {
    throw new AdminError('El archivo no es un respaldo válido: se esperaba un objeto JSON.');
  }
  if (data.app !== BACKUP_APP) {
    throw new AdminError('El archivo no corresponde a esta aplicación (app inválido).');
  }
  if (data.schemaVersion !== DB_VERSION) {
    throw new AdminError(
      `Versión de esquema incompatible: se esperaba ${DB_VERSION} y el archivo trae ${String(data.schemaVersion)}.`,
    );
  }
  if (!isPlainObject(data.stores)) {
    throw new AdminError('El respaldo no contiene la sección de datos (stores).');
  }
  const stores: Record<string, unknown[]> = {};
  for (const storeName of BACKUP_STORES) {
    const records = data.stores[storeName];
    if (!Array.isArray(records)) {
      throw new AdminError(`El respaldo no contiene el almacén “${storeName}”.`);
    }
    const keyField = PRIMARY_KEYS[storeName];
    for (const record of records) {
      if (!isPlainObject(record)) {
        throw new AdminError(`El almacén “${storeName}” contiene un registro inválido.`);
      }
      if (keyField && !(keyField in record)) {
        throw new AdminError(
          `Un registro de “${storeName}” no tiene su clave (${keyField}). El archivo está incompleto o corrupto.`,
        );
      }
      if (storeName === 'meta' && record.key === 'session') {
        // La sesión nunca viaja en el respaldo ni se restaura desde un archivo.
        continue;
      }
    }
    stores[storeName] = records.filter(
      (record) =>
        !(storeName === 'meta' && isPlainObject(record) && record.key === 'session'),
    );
  }
  return {
    app: BACKUP_APP,
    schemaVersion: DB_VERSION,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
    stores,
  };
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
  return {
    app: BACKUP_APP,
    schemaVersion: DB_VERSION,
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
 * transacción. La sesión actual NO se importa: se conserva la clave
 * `meta.session` existente (si el usuario ya no existe, el caller cierra sesión).
 */
export async function importBackup(db: IDBDatabase, data: unknown): Promise<BackupFile> {
  const backup = validateBackup(data);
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
  return backup;
}
