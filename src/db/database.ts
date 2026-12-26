import { migrateArticleRecord, migrateProductRecord } from '../lib/editorial';

export const DB_NAME = 'bonsai-store';
export const DB_VERSION = 2;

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
  tx: IDBTransaction,
  name: StoreName,
  options: IDBObjectStoreParameters,
): IDBObjectStore {
  return db.objectStoreNames.contains(name)
    ? tx.objectStore(name)
    : db.createObjectStore(name, options);
}

/**
 * Migra un store dentro de la transacción `versionchange` encolando las
 * peticiones de forma síncrona en callbacks (sin `await`), para que la
 * transacción no se cierre antes de terminar. Cualquier error aborta toda la
 * actualización de forma atómica.
 */
function migrateStoreInPlace(
  tx: IDBTransaction,
  storeName: 'products' | 'articles',
  migrate: (record: unknown) => unknown,
  onError: (error: Error) => void,
): void {
  const store = tx.objectStore(storeName);
  const cursorRequest = store.openCursor();
  cursorRequest.onerror = () => {
    onError(
      cursorRequest.error ??
        new Error(`No se pudo leer el almacén “${storeName}” durante la migración.`),
    );
  };
  cursorRequest.onsuccess = () => {
    const cursor = cursorRequest.result;
    if (!cursor) return;
    try {
      const updateRequest = cursor.update(migrate(cursor.value));
      updateRequest.onerror = () => {
        onError(
          updateRequest.error ??
            new Error(`No se pudo guardar un registro migrado de “${storeName}”.`),
        );
      };
    } catch (error) {
      const wrapped =
        error instanceof Error
          ? error
          : new Error(`No se pudo migrar un registro de “${storeName}”.`);
      onError(wrapped);
      try {
        tx.abort();
      } catch {
        // La transacción ya pudo haberse abortado.
      }
      return;
    }
    cursor.continue();
  };
}

function setupStores(db: IDBDatabase, tx: IDBTransaction): void {
  const products = ensureStore(db, tx, 'products', { keyPath: 'id' });
  ensureIndex(products, 'slug', 'slug', { unique: true });
  ensureIndex(products, 'categoryId', 'categoryId');
  ensureIndex(products, 'priceCents', 'priceCents');
  ensureIndex(products, 'difficulty', 'difficulty');
  ensureIndex(products, 'featured', 'featured');
  ensureIndex(products, 'status', 'status');

  const categories = ensureStore(db, tx, 'categories', { keyPath: 'id' });
  ensureIndex(categories, 'slug', 'slug', { unique: true });

  const users = ensureStore(db, tx, 'users', { keyPath: 'id' });
  ensureIndex(users, 'email', 'email', { unique: true });

  const cartItems = ensureStore(db, tx, 'cartItems', { keyPath: 'id' });
  ensureIndex(cartItems, 'ownerId', 'ownerId');

  const favorites = ensureStore(db, tx, 'favorites', { keyPath: 'id' });
  ensureIndex(favorites, 'ownerId', 'ownerId');

  const orders = ensureStore(db, tx, 'orders', { keyPath: 'id' });
  ensureIndex(orders, 'ownerId', 'ownerId');
  ensureIndex(orders, 'createdAt', 'createdAt');

  const reviews = ensureStore(db, tx, 'reviews', { keyPath: 'id' });
  ensureIndex(reviews, 'productId', 'productId');

  const articles = ensureStore(db, tx, 'articles', { keyPath: 'id' });
  ensureIndex(articles, 'slug', 'slug', { unique: true });
  ensureIndex(articles, 'publishedAt', 'publishedAt');
  ensureIndex(articles, 'status', 'status');

  ensureStore(db, tx, 'coupons', { keyPath: 'code' });
  ensureStore(db, tx, 'leads', { keyPath: 'id' });
  ensureStore(db, tx, 'meta', { keyPath: 'key' });
}

function upgrade(
  db: IDBDatabase,
  tx: IDBTransaction,
  oldVersion: number,
  reportError: (error: Error) => void,
): void {
  setupStores(db, tx);

  if (oldVersion < 2) {
    migrateStoreInPlace(tx, 'products', (record) => migrateProductRecord(record), reportError);
    migrateStoreInPlace(tx, 'articles', (record) => migrateArticleRecord(record), reportError);
  }
}

export function openDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('IndexedDB no está disponible en este navegador.'));
  }

  return new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest;
    let upgradeError: Error | null = null;

    const reportUpgradeError = (error: Error) => {
      if (!upgradeError) upgradeError = error;
    };

    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (error) {
      reject(error instanceof Error ? error : new Error('No se pudo abrir IndexedDB.'));
      return;
    }

    request.onupgradeneeded = (event) => {
      const tx = request.transaction;
      if (!tx) {
        upgradeError = new Error('No se pudo iniciar la migración de IndexedDB.');
        request.result.close();
        return;
      }
      const oldVersion = (event as IDBVersionChangeEvent).oldVersion ?? 0;
      try {
        upgrade(request.result, tx, oldVersion, reportUpgradeError);
      } catch (error) {
        reportUpgradeError(
          error instanceof Error
            ? error
            : new Error('No se pudo actualizar la base de datos local.'),
        );
        try {
          tx.abort();
        } catch {
          // La transacción ya pudo haberse abortado.
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      reject(
        upgradeError ??
          request.error ??
          new Error('No se pudo abrir IndexedDB.'),
      );
    };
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
