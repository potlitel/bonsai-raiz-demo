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
import { commerceErrorMessage } from './commerceError';
import { ACTIVE_OWNER_ID } from './owner';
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
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function recordId(productId: string): string {
  return `${ACTIVE_OWNER_ID}:${productId}`;
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { status, repositories } = useStore();
  const { toast } = useToast();
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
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
      .listByOwner(ACTIVE_OWNER_ID)
      .then((loaded) => {
        if (cancelled) return;
        setFavorites(loaded);
        setLoadingRecords(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setFavorites([]);
        setError(commerceErrorMessage(loadError, 'No se pudieron cargar los favoritos.'));
        setLoadingRecords(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, repositories]);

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
        const favorited = await repositories.favorites.toggle(ACTIVE_OWNER_ID, productId);
        if (favorited) {
          const record: FavoriteRecord = {
            id: recordId(productId),
            ownerId: ACTIVE_OWNER_ID,
            productId,
            addedAt: new Date().toISOString(),
          };
          setFavorites((previous) => [
            record,
            ...previous.filter((item) => item.productId !== productId),
          ]);
        } else {
          setFavorites((previous) => previous.filter((item) => item.productId !== productId));
        }
        return favorited;
      } catch (mutationError) {
        toast.error(
          commerceErrorMessage(mutationError, 'No se pudo actualizar el favorito.'),
        );
        throw mutationError;
      }
    },
    [repositories, toast],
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
    }),
    [favorites, favoriteIds, count, loading, error, isFavorite, toggle],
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
