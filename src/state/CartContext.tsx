import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartItemRecord, Product } from '../types';
import { commerceErrorMessage } from './commerceError';
import { ACTIVE_OWNER_ID } from './owner';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

export interface CartItem {
  id: string;
  ownerId: string;
  productId: string;
  qty: number;
  addedAt: string;
  product: Product | null;
  unitPriceCents: number;
  subtotalCents: number;
  exceedsStock: boolean;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotalCents: number;
  loading: boolean;
  error: string | null;
  add: (productId: string, qty?: number) => Promise<CartItemRecord>;
  setQty: (productId: string, qty: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

function recordKey(ownerId: string, productId: string): string {
  return `${ownerId}:${productId}`;
}

function upsertRecord(records: CartItemRecord[], record: CartItemRecord): CartItemRecord[] {
  const index = records.findIndex((item) => item.id === record.id);
  if (index === -1) return [...records, record];
  const next = [...records];
  next[index] = record;
  return next;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { status, products, repositories } = useStore();
  const { toast } = useToast();
  const [records, setRecords] = useState<CartItemRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'error') {
      setLoadingRecords(false);
      return undefined;
    }
    if (status !== 'ready' || !repositories) {
      setLoadingRecords(true);
      return undefined;
    }

    let cancelled = false;
    setLoadingRecords(true);
    setError(null);

    repositories.cart
      .listByOwner(ACTIVE_OWNER_ID)
      .then((loaded) => {
        if (cancelled) return;
        setRecords(loaded);
        setLoadingRecords(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setRecords([]);
        setError(commerceErrorMessage(loadError, 'No se pudo cargar el carrito.'));
        setLoadingRecords(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, repositories]);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const items = useMemo<CartItem[]>(
    () =>
      records.map((record) => {
        const product = productById.get(record.productId) ?? null;
        const unitPriceCents = product?.priceCents ?? 0;
        return {
          id: record.id,
          ownerId: record.ownerId,
          productId: record.productId,
          qty: record.qty,
          addedAt: record.addedAt,
          product,
          unitPriceCents,
          subtotalCents: unitPriceCents * record.qty,
          exceedsStock: product ? record.qty > product.stock : true,
        };
      }),
    [records, productById],
  );

  const count = useMemo(() => items.reduce((total, item) => total + item.qty, 0), [items]);
  const subtotalCents = useMemo(
    () => items.reduce((total, item) => total + item.subtotalCents, 0),
    [items],
  );

  const requireRepositories = useCallback(() => {
    if (!repositories) {
      const unavailable = new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      toast.error(unavailable.message);
      return null;
    }
    return repositories;
  }, [repositories, toast]);

  const add = useCallback(
    async (productId: string, qty = 1): Promise<CartItemRecord> => {
      if (!Number.isInteger(qty) || qty <= 0) {
        const invalid = new RangeError('La cantidad debe ser un número entero mayor a 0.');
        toast.error(invalid.message);
        throw invalid;
      }
      const repos = requireRepositories();
      if (!repos) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      try {
        const record = await repos.cart.add(ACTIVE_OWNER_ID, productId, qty);
        setRecords((previous) => upsertRecord(previous, record));
        return record;
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo agregar el producto al carrito.'),
        );
        throw mutationError;
      }
    },
    [requireRepositories, toast],
  );

  const setQty = useCallback(
    async (productId: string, qty: number): Promise<void> => {
      if (!Number.isInteger(qty) || qty < 0) {
        const invalid = new RangeError('La cantidad debe ser un número entero mayor o igual a 0.');
        toast.error(invalid.message);
        throw invalid;
      }
      const repos = requireRepositories();
      if (!repos) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      try {
        const record = await repos.cart.setQty(ACTIVE_OWNER_ID, productId, qty);
        const id = recordKey(ACTIVE_OWNER_ID, productId);
        setRecords((previous) => {
          if (!record) return previous.filter((item) => item.id !== id);
          return upsertRecord(previous, record);
        });
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo actualizar la cantidad del carrito.'),
        );
        throw mutationError;
      }
    },
    [requireRepositories, toast],
  );

  const remove = useCallback(
    async (productId: string): Promise<void> => {
      const repos = requireRepositories();
      if (!repos) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      try {
        await repos.cart.remove(ACTIVE_OWNER_ID, productId);
        const id = recordKey(ACTIVE_OWNER_ID, productId);
        setRecords((previous) => previous.filter((item) => item.id !== id));
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo eliminar el producto del carrito.'),
        );
        throw mutationError;
      }
    },
    [requireRepositories, toast],
  );

  const loading = status === 'loading' || loadingRecords;

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotalCents,
      loading,
      error,
      add,
      setQty,
      remove,
    }),
    [items, count, subtotalCents, loading, error, add, setQty, remove],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }
  return context;
}
