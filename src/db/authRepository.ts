import type {
  CartItemRecord,
  FavoriteRecord,
  MetaRecord,
  Product,
  SessionRecord,
  UserRecord,
} from '../types';
import { requestToPromise, runTx } from './database';
import { CryptoUnavailableError, derivePassword, generateSalt, verifyPassword } from './crypto';

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
    Object.setPrototypeOf(this, AuthError.prototype);
  }
}

export { CryptoUnavailableError };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase('es');
}

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(normalizeEmail(email));
}

function newUserId(): string {
  if (typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto) {
    return globalThis.crypto.randomUUID();
  }
  return `u-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function setSession(db: IDBDatabase, userId: string): Promise<void> {
  const tx = db.transaction('meta', 'readwrite');
  tx.objectStore('meta').put({
    key: 'session',
    value: { userId, createdAt: new Date().toISOString() },
  } satisfies MetaRecord<SessionRecord>);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('No se pudo guardar la sesión.'));
    tx.onabort = () => reject(tx.error ?? new Error('Se abortó al guardar la sesión.'));
  });
}

export const authRepository = {
  async getUser(db: IDBDatabase, id: string): Promise<UserRecord | undefined> {
    const request = db.transaction('users', 'readonly').objectStore('users').get(id);
    return (await requestToPromise(request)) as UserRecord | undefined;
  },

  async getByEmail(db: IDBDatabase, email: string): Promise<UserRecord | undefined> {
    const index = db
      .transaction('users', 'readonly')
      .objectStore('users')
      .index('email');
    return (await requestToPromise(index.get(normalizeEmail(email)))) as
      | UserRecord
      | undefined;
  },

  async getSession(db: IDBDatabase): Promise<SessionRecord | undefined> {
    const request = db.transaction('meta', 'readonly').objectStore('meta').get('session');
    const record = (await requestToPromise(request)) as
      | MetaRecord<SessionRecord>
      | undefined;
    return record?.value;
  },

  async clearSession(db: IDBDatabase): Promise<void> {
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').delete('session');
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('No se pudo cerrar la sesión.'));
      tx.onabort = () => reject(tx.error ?? new Error('Se abortó al cerrar la sesión.'));
    });
  },

  async register(
    db: IDBDatabase,
    input: { name: string; email: string; password: string },
  ): Promise<UserRecord> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);
    if (name.length < 2) {
      throw new AuthError('Escribe tu nombre (al menos 2 caracteres).');
    }
    if (!isValidEmail(email)) {
      throw new AuthError('Escribe un correo válido, por ejemplo tu@correo.demo.');
    }
    if (input.password.length < 8) {
      throw new AuthError('La contraseña debe tener al menos 8 caracteres.');
    }

    const existing = await authRepository.getByEmail(db, email);
    if (existing) {
      throw new AuthError('Ya existe una cuenta con este correo. Inicia sesión.');
    }

    const salt = generateSalt();
    const passHash = await derivePassword(input.password, salt);
    const user: UserRecord = {
      id: newUserId(),
      name,
      email,
      passHash,
      salt,
      role: 'customer',
      createdAt: new Date().toISOString(),
    };

    try {
      const tx = db.transaction('users', 'readwrite');
      tx.objectStore('users').add(user);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('No se pudo crear la cuenta.'));
        tx.onabort = () => reject(tx.error ?? new Error('Se abortó al crear la cuenta.'));
      });
    } catch (error) {
      // ConstraintError del índice único de email = duplicado en carrera.
      if (error instanceof Error && /constraint/i.test(error.message)) {
        throw new AuthError('Ya existe una cuenta con este correo. Inicia sesión.');
      }
      throw error;
    }

    await setSession(db, user.id);
    return user;
  },

  async verifyLogin(
    db: IDBDatabase,
    email: string,
    password: string,
  ): Promise<UserRecord> {
    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized) || !password) {
      throw new AuthError('Email o contraseña incorrectos.');
    }
    const user = await authRepository.getByEmail(db, normalized);
    if (!user) {
      throw new AuthError('Email o contraseña incorrectos.');
    }
    const ok = await verifyPassword(password, user.salt, user.passHash);
    if (!ok) {
      throw new AuthError('Email o contraseña incorrectos.');
    }
    await setSession(db, user.id);
    return user;
  },
};

export interface MergeResult {
  mergedCartItems: number;
  cappedProductNames: string[];
}

/**
 * Fusiona carrito y favoritos de invitado (`guest`) con los del usuario
 * (`u:<userId>`) en una única transacción. Suma con tope en stock y
 * elimina los registros de invitado.
 */
export async function mergeGuestData(db: IDBDatabase, userId: string): Promise<MergeResult> {
  const userOwner = `u:${userId}`;
  return runTx<MergeResult>(
    db,
    ['cartItems', 'favorites', 'products'],
    'readwrite',
    async (tx) => {
      const cart = tx.objectStore('cartItems');
      const favorites = tx.objectStore('favorites');
      const products = tx.objectStore('products');

      const guestCart = (await requestToPromise(
        cart.index('ownerId').getAll('guest'),
      )) as CartItemRecord[];
      const guestFavorites = (await requestToPromise(
        favorites.index('ownerId').getAll('guest'),
      )) as FavoriteRecord[];
      const cappedProductNames: string[] = [];

      for (const item of guestCart) {
        const product = (await requestToPromise(products.get(item.productId))) as
          | Product
          | undefined;
        const userKey = `${userOwner}:${item.productId}`;
        const existing = (await requestToPromise(cart.get(userKey))) as
          | CartItemRecord
          | undefined;
        if (product && product.stock > 0) {
          const wanted = (existing?.qty ?? 0) + item.qty;
          const qty = Math.min(product.stock, wanted);
          if (wanted > product.stock) cappedProductNames.push(product.name);
          await requestToPromise(
            cart.put({
              id: userKey,
              ownerId: userOwner,
              productId: item.productId,
              qty,
              addedAt: existing?.addedAt ?? item.addedAt,
            } satisfies CartItemRecord),
          );
        }
        await requestToPromise(cart.delete(item.id));
      }

      for (const favorite of guestFavorites) {
        const userKey = `${userOwner}:${favorite.productId}`;
        const existing = (await requestToPromise(favorites.get(userKey))) as
          | FavoriteRecord
          | undefined;
        if (!existing) {
          await requestToPromise(
            favorites.put({
              id: userKey,
              ownerId: userOwner,
              productId: favorite.productId,
              addedAt: favorite.addedAt,
            } satisfies FavoriteRecord),
          );
        }
        await requestToPromise(favorites.delete(favorite.id));
      }

      return { mergedCartItems: guestCart.length, cappedProductNames };
    },
  );
}
