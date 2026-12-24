import { SEED_VERSION, seedCategories, seedProducts, seedSettings } from '../seed';
import type { MetaRecord } from '../types';
import { requestToPromise, txDone } from './database';

export async function seedIfNeeded(db: IDBDatabase): Promise<boolean> {
  const current = (await requestToPromise(
    db.transaction('meta', 'readonly').objectStore('meta').get('seedVersion'),
  )) as MetaRecord<string> | undefined;

  if (current?.value === SEED_VERSION) {
    return false;
  }

  const tx = db.transaction(['products', 'categories', 'meta'], 'readwrite');
  const products = tx.objectStore('products');
  const categories = tx.objectStore('categories');
  const meta = tx.objectStore('meta');

  for (const category of seedCategories) {
    categories.put(category);
  }
  for (const product of seedProducts) {
    products.put(product);
  }

  meta.put({ key: 'seedVersion', value: SEED_VERSION } satisfies MetaRecord<string>);
  meta.put({ key: 'settings', value: seedSettings } satisfies MetaRecord<typeof seedSettings>);

  const counterRequest = meta.get('orderCounter');
  counterRequest.onsuccess = () => {
    if (counterRequest.result === undefined) {
      meta.put({ key: 'orderCounter', value: 0 } satisfies MetaRecord<number>);
    }
  };

  await txDone(tx);
  return true;
}
