import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { FavoriteRecord } from '../types';
import { useAuth } from './AuthContext';
import { commerceErrorMessage } from './commerceError';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

interface FavoritesContextValue {
  favorites: FavoriteRecord[];
  favoriteIds: ReadonlySet<string>;
  count: number;
  loading: boolean;
  error: string | null;
  isFavorite: (productId: string) => boolean;
  toggle: (productId: string) => Promise<boolean>;
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function recordId(owner: string, productId: string): string {
  return `${owner}:${productId}`;
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { status, repositories, products } = useStore();
  const { owner: activeOwner } = useAuth();
  const { toast } = useToast();
  const [records, setRecords] = useState<FavoriteRecord[]>([]);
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

    repositories.favorites
      .listByOwner(activeOwner)
      .then((loaded) => {
        if (cancelled) return;
        setRecords(loaded);
        setLoadingRecords(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setRecords([]);
        setError(commerceErrorMessage(loadError, 'No se pudieron cargar los favoritos.'));
        setLoadingRecords(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, repositories, activeOwner]);

  const refresh = useCallback(async () => {
    if (!repositories) return;
    setLoadingRecords(true);
    try {
      const loaded = await repositories.favorites.listByOwner(activeOwner);
      setRecords(loaded);
      setError(null);
    } catch (loadError) {
      setError(commerceErrorMessage(loadError, 'No se pudieron cargar los favoritos.'));
    } finally {
      setLoadingRecords(false);
    }
  }, [repositories, activeOwner]);

  // Los registros no publicados permanecen en IndexedDB, pero se ocultan del
  // listado, del contador y de `favoriteIds` de las superficies públicas.
  const publishedProductIds = useMemo(
    () =>
      new Set(
        products
          .filter((product) => product.status === 'publicado')
          .map((product) => product.id),
      ),
    [products],
  );

  const favorites = useMemo(
    () => records.filter((record) => publishedProductIds.has(record.productId)),
    [records, publishedProductIds],
  );

  const favoriteIds = useMemo(
    () => new Set(favorites.map((record) => record.productId)),
    [favorites],
  );

  const count = favoriteIds.size;

  const isFavorite = useCallback(
    (productId: string) => favoriteIds.has(productId),
    [favoriteIds],
  );

  const toggle = useCallback(
    async (productId: string): Promise<boolean> => {
      if (!repositories) {
        const unavailable = new Error(
          'El almacenamiento local aún no está listo. Intenta nuevamente.',
        );
        toast.error(unavailable.message);
        throw unavailable;
      }
      try {
        const favorited = await repositories.favorites.toggle(activeOwner, productId);
        if (favorited) {
          const record: FavoriteRecord = {
            id: recordId(activeOwner, productId),
            ownerId: activeOwner,
            productId,
            addedAt: new Date().toISOString(),
          };
          setRecords((previous) => [
            record,
            ...previous.filter((item) => item.productId !== productId),
          ]);
        } else {
          setRecords((previous) => previous.filter((item) => item.productId !== productId));
        }
        return favorited;
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo actualizar el favorito.'),
        );
        throw mutationError;
      }
    },
    [repositories, toast, activeOwner],
  );

  const loading = status === 'loading' || loadingRecords;

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favorites,
      favoriteIds,
      count,
      loading,
      error,
      isFavorite,
      toggle,
      refresh,
    }),
    [favorites, favoriteIds, count, loading, error, isFavorite, toggle, refresh],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites debe usarse dentro de FavoritesProvider');
  }
  return context;
}
