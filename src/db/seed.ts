import {
  SEED_VERSION,
  seedArticles,
  seedCategories,
  seedContent,
  seedProducts,
  seedReviews,
  seedSettings,
} from '../seed';
import type { MetaRecord } from '../types';
import { requestToPromise, txDone } from './database';

export async function seedIfNeeded(db: IDBDatabase): Promise<boolean> {
  const current = (await requestToPromise(
    db.transaction('meta', 'readonly').objectStore('meta').get('seedVersion'),
  )) as MetaRecord<string> | undefined;

  if (current?.value === SEED_VERSION) {
    return false;
  }

  const tx = db.transaction(
    ['products', 'categories', 'reviews', 'articles', 'meta'],
    'readwrite',
  );
  const products = tx.objectStore('products');
  const categories = tx.objectStore('categories');
  const reviews = tx.objectStore('reviews');
  const articles = tx.objectStore('articles');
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
