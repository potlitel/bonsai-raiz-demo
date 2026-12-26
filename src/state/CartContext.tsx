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
import { useAuth } from './AuthContext';
import { commerceErrorMessage } from './commerceError';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

export interface CartItem {
  id: string;
  ownerId: string;
  productId: string;
  qty: number;
  addedAt: string;
  product: Product | null;
  available: boolean;
  unitPriceCents: number;
  subtotalCents: number;
  exceedsStock: boolean;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotalCents: number;
  unavailableCount: number;
  loading: boolean;
  error: string | null;
  add: (productId: string, qty?: number) => Promise<CartItemRecord>;
  setQty: (productId: string, qty: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  refresh: () => Promise<void>;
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
  const { owner: activeOwner } = useAuth();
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
      .listByOwner(activeOwner)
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
  }, [status, repositories, activeOwner]);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const items = useMemo<CartItem[]>(
    () =>
      records.map((record) => {
        const product = productById.get(record.productId) ?? null;
        const available = product !== null && product.status === 'publicado';
        const unitPriceCents = available && product ? product.priceCents : 0;
        return {
          id: record.id,
          ownerId: record.ownerId,
          productId: record.productId,
          qty: record.qty,
          addedAt: record.addedAt,
          product,
          available,
          unitPriceCents,
          subtotalCents: available ? unitPriceCents * record.qty : 0,
          exceedsStock: available && product ? record.qty > product.stock : false,
        };
      }),
    [records, productById],
  );

  const count = useMemo(() => items.reduce((total, item) => total + item.qty, 0), [items]);
  const subtotalCents = useMemo(
    () => items.reduce((total, item) => (item.available ? total + item.subtotalCents : total), 0),
    [items],
  );
  const unavailableCount = useMemo(
    () => items.reduce((total, item) => (item.available ? total : total + 1), 0),
    [items],
  );

  const refresh = useCallback(async () => {
    if (!repositories) return;
    setLoadingRecords(true);
    try {
      const loaded = await repositories.cart.listByOwner(activeOwner);
      setRecords(loaded);
      setError(null);
    } catch (loadError) {
      setError(commerceErrorMessage(loadError, 'No se pudo cargar el carrito.'));
    } finally {
      setLoadingRecords(false);
    }
  }, [repositories, activeOwner]);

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
        const record = await repos.cart.add(activeOwner, productId, qty);
        setRecords((previous) => upsertRecord(previous, record));
        return record;
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo agregar el producto al carrito.'),
        );
        throw mutationError;
      }
    },
    [requireRepositories, toast, activeOwner],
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
        const record = await repos.cart.setQty(activeOwner, productId, qty);
        const id = recordKey(activeOwner, productId);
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
    [requireRepositories, toast, activeOwner],
  );

  const remove = useCallback(
    async (productId: string): Promise<void> => {
      const repos = requireRepositories();
      if (!repos) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      try {
        await repos.cart.remove(activeOwner, productId);
        const id = recordKey(activeOwner, productId);
        setRecords((previous) => previous.filter((item) => item.id !== id));
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo eliminar el producto del carrito.'),
        );
        throw mutationError;
      }
    },
    [requireRepositories, toast, activeOwner],
  );

  const loading = status === 'loading' || loadingRecords;

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotalCents,
      unavailableCount,
      loading,
      error,
      add,
      setQty,
      remove,
      refresh,
    }),
    [items, count, subtotalCents, unavailableCount, loading, error, add, setQty, remove, refresh],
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
