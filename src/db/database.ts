export const DB_NAME = 'bonsai-store';
export const DB_VERSION = 1;

export const STORE_NAMES = [
  'products',
  'categories',
  'users',
  'cartItems',
  'favorites',
  'orders',
  'reviews',
  'articles',
  'coupons',
  'leads',
  'meta',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Error de IndexedDB'));
  });
}

export function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Transacción abortada'));
    tx.onerror = () => reject(tx.error ?? new Error('Error en la transacción'));
  });
}

function ensureIndex(
  store: IDBObjectStore,
  name: string,
  keyPath: string | string[],
  options?: IDBIndexParameters,
): void {
  if (!store.indexNames.contains(name)) {
    store.createIndex(name, keyPath, options);
  }
}

function ensureStore(
  db: IDBDatabase,
  name: StoreName,
  options: IDBObjectStoreParameters,
): IDBObjectStore {
  return db.objectStoreNames.contains(name)
    ? db.transaction(name, 'versionchange').objectStore(name)
    : db.createObjectStore(name, options);
}

function upgrade(db: IDBDatabase): void {
  const products = ensureStore(db, 'products', { keyPath: 'id' });
  ensureIndex(products, 'slug', 'slug', { unique: true });
  ensureIndex(products, 'categoryId', 'categoryId');
  ensureIndex(products, 'priceCents', 'priceCents');
  ensureIndex(products, 'difficulty', 'difficulty');
  ensureIndex(products, 'featured', 'featured');

  const categories = ensureStore(db, 'categories', { keyPath: 'id' });
  ensureIndex(categories, 'slug', 'slug', { unique: true });

  const users = ensureStore(db, 'users', { keyPath: 'id' });
  ensureIndex(users, 'email', 'email', { unique: true });

  const cartItems = ensureStore(db, 'cartItems', { keyPath: 'id' });
  ensureIndex(cartItems, 'ownerId', 'ownerId');

  const favorites = ensureStore(db, 'favorites', { keyPath: 'id' });
  ensureIndex(favorites, 'ownerId', 'ownerId');

  const orders = ensureStore(db, 'orders', { keyPath: 'id' });
  ensureIndex(orders, 'ownerId', 'ownerId');
  ensureIndex(orders, 'createdAt', 'createdAt');

  const reviews = ensureStore(db, 'reviews', { keyPath: 'id' });
  ensureIndex(reviews, 'productId', 'productId');

  const articles = ensureStore(db, 'articles', { keyPath: 'id' });
  ensureIndex(articles, 'slug', 'slug', { unique: true });
  ensureIndex(articles, 'publishedAt', 'publishedAt');

  ensureStore(db, 'coupons', { keyPath: 'code' });
  ensureStore(db, 'leads', { keyPath: 'id' });
  ensureStore(db, 'meta', { keyPath: 'key' });
}

export function openDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('IndexedDB no está disponible en este navegador.'));
  }

  return new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error instanceof Error ? error : new Error('No se pudo abrir IndexedDB.'));
      return;
    }

    request.onupgradeneeded = () => {
      upgrade(request.result);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('No se pudo abrir IndexedDB.'));
    request.onblocked = () => reject(new Error('IndexedDB está bloqueado por otra pestaña.'));
  });
}

export async function runTx<T>(
  db: IDBDatabase,
  stores: StoreName | StoreName[],
  mode: IDBTransactionMode,
  fn: (tx: IDBTransaction) => Promise<T> | T,
): Promise<T> {
  const tx = db.transaction(stores, mode);
  let result: T;
  try {
    result = await fn(tx);
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // La transacción ya pudo haberse abortado por el propio error.
    }
    throw error;
  }
  await txDone(tx);
  return result;
}
