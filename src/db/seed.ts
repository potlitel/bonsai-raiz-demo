import {
  SEED_VERSION,
  seedArticles,
  seedCategories,
  seedContent,
  seedCoupon,
  seedProducts,
  seedReviews,
  seedSettings,
  seedUsers,
} from '../seed';
import type { MetaRecord, UserRecord } from '../types';
import { derivePassword, generateSalt, isCryptoAvailable } from './crypto';
import { requestToPromise, txDone } from './database';

/**
 * Usuarios demo del seed que todavía no existen (por índice email único).
 * Deriva hash/salt antes de abrir la transacción de escritura.
 * Si crypto.subtle no está disponible devuelve [] (login deshabilitado).
 */
export async function collectMissingSeedUsers(db: IDBDatabase): Promise<UserRecord[]> {
  if (!isCryptoAvailable()) return [];
  const missing: UserRecord[] = [];
  for (const seedUser of seedUsers) {
    const email = seedUser.email.trim().toLocaleLowerCase('es');
    const existing = await requestToPromise(
      db.transaction('users', 'readonly').objectStore('users').index('email').get(email),
    );
    if (existing !== undefined) continue;
    const salt = generateSalt();
    const passHash = await derivePassword(seedUser.password, salt);
    missing.push({
      id: `seed-${seedUser.role}`,
      name: seedUser.name,
      email,
      passHash,
      salt,
      role: seedUser.role,
      createdAt: new Date().toISOString(),
    });
  }
  return missing;
}

export async function seedIfNeeded(db: IDBDatabase): Promise<boolean> {
  const current = (await requestToPromise(
    db.transaction('meta', 'readonly').objectStore('meta').get('seedVersion'),
  )) as MetaRecord<string> | undefined;

  if (current?.value === SEED_VERSION) {
    return false;
  }

  const missingUsers = await collectMissingSeedUsers(db);

  const tx = db.transaction(
    ['products', 'categories', 'reviews', 'articles', 'coupons', 'users', 'meta'],
    'readwrite',
  );
  const products = tx.objectStore('products');
  const categories = tx.objectStore('categories');
  const reviews = tx.objectStore('reviews');
  const articles = tx.objectStore('articles');
  const coupons = tx.objectStore('coupons');
  const users = tx.objectStore('users');
  const meta = tx.objectStore('meta');

  for (const category of seedCategories) {
    categories.put(category);
  }
  for (const product of seedProducts) {
    products.put(product);
  }
  for (const review of seedReviews) {
    reviews.put(review);
  }
  for (const article of seedArticles) {
    articles.put(article);
  }
  coupons.put(seedCoupon);
  for (const user of missingUsers) {
    users.put(user);
  }

  meta.put({ key: 'seedVersion', value: SEED_VERSION } satisfies MetaRecord<string>);
  meta.put({ key: 'settings', value: seedSettings } satisfies MetaRecord<typeof seedSettings>);
  meta.put({ key: 'content', value: seedContent } satisfies MetaRecord<typeof seedContent>);

  const counterRequest = meta.get('orderCounter');
  counterRequest.onsuccess = () => {
    if (counterRequest.result === undefined) {
      meta.put({ key: 'orderCounter', value: 0 } satisfies MetaRecord<number>);
    }
  };

  await txDone(tx);
  return true;
}
