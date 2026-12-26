import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { articlesRepository, categoriesRepository, metaRepository, productsRepository } from '../db/repositories';
import { couponsRepository } from '../db/couponsRepository';
import { ordersRepository } from '../db/ordersRepository';
import { computeGreenhouseKpis, type GreenhouseKpis } from '../lib/greenhouse';
import type { Article, Category, CouponRecord, HomeContent, OrderRecord, Product } from '../types';
import { commerceErrorMessage } from '../state/commerceError';
import { useCart } from '../state/CartContext';
import { useFavorites } from '../state/FavoritesContext';
import { useStore } from '../state/StoreContext';

export type GreenhouseDataStatus = 'loading' | 'ready' | 'error';

export interface GreenhouseData {
  products: Product[];
  articles: Article[];
  categories: Category[];
  orders: OrderRecord[];
  coupons: CouponRecord[];
  content: HomeContent | null;
}

export interface RefreshSurfacesOptions {
  store?: boolean;
  cart?: boolean;
  favorites?: boolean;
}

const EMPTY_DATA: GreenhouseData = {
  products: [],
  articles: [],
  categories: [],
  orders: [],
  coupons: [],
  content: null,
};

async function fetchGreenhouseData(db: IDBDatabase): Promise<GreenhouseData> {
  const [products, articles, categories, orders, coupons, content] = await Promise.all([
    productsRepository.listAll(db),
    articlesRepository.listAll(db),
    categoriesRepository.list(db),
    ordersRepository.listAll(db),
    couponsRepository.listAll(db),
    metaRepository.getContent(db),
  ]);
  return {
    products,
    articles,
    categories,
    orders,
    coupons,
    content: content ?? null,
  };
}

/**
 * Datos administrativos de El invernadero: carga todos los productos, guías,
 * categorías, pedidos, cupones y contenido; calcula los KPIs y coordina el
 * refresco de las superficies públicas después de cada mutación.
 */
export function useGreenhouseData() {
  const {
    db,
    status: storeStatus,
    error: storeError,
    retry: retryStore,
    refresh: refreshStore,
  } = useStore();
  const { refresh: refreshCart } = useCart();
  const { refresh: refreshFavorites } = useFavorites();

  const [data, setData] = useState<GreenhouseData>(EMPTY_DATA);
  const [status, setStatus] = useState<GreenhouseDataStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (showLoading: boolean): Promise<void> => {
      if (storeStatus !== 'ready' || !db) return;
      const requestId = ++requestIdRef.current;
      if (showLoading) {
        setStatus('loading');
        setError(null);
      }
      try {
        const loaded = await fetchGreenhouseData(db);
        if (requestId !== requestIdRef.current) return;
        setData(loaded);
        setStatus('ready');
        setError(null);
      } catch (loadError) {
        if (requestId !== requestIdRef.current) return;
        setError(
          commerceErrorMessage(loadError, 'No se pudieron cargar los datos del invernadero.'),
        );
        setStatus('error');
      }
    },
    [db, storeStatus],
  );

  useEffect(() => {
    if (storeStatus === 'loading') {
      setStatus('loading');
      return undefined;
    }
    if (storeStatus === 'error') {
      setError(storeError ?? 'No se pudo abrir el almacenamiento local.');
      setStatus('error');
      return undefined;
    }
    void load(true);
    return () => {
      requestIdRef.current += 1;
    };
  }, [storeStatus, storeError, load, attempt]);

  const retry = useCallback(() => {
    if (storeStatus === 'error') {
      retryStore();
      return;
    }
    setAttempt((value) => value + 1);
  }, [storeStatus, retryStore]);

  /** Recarga solo los datos administrativos sin vaciar la vista actual. */
  const reload = useCallback(async () => {
    await load(false);
  }, [load]);

  /**
   * Recarga los datos del invernadero y refresca store, carrito y favoritos
   * sobre la misma conexión de IndexedDB, sin recargar la página.
   */
  const refreshAll = useCallback(
    async (options: RefreshSurfacesOptions = {}): Promise<void> => {
      const { store = true, cart = true, favorites = true } = options;
      await load(false);
      if (store) await refreshStore();
      if (cart) await refreshCart();
      if (favorites) await refreshFavorites();
    },
    [load, refreshStore, refreshCart, refreshFavorites],
  );

  const kpis = useMemo<GreenhouseKpis>(
    () =>
      computeGreenhouseKpis({
        products: data.products,
        articles: data.articles,
        orders: data.orders,
        coupons: data.coupons,
      }),
    [data.products, data.articles, data.orders, data.coupons],
  );

  return {
    status,
    error,
    data,
    kpis,
    reload,
    refreshAll,
    retry,
  };
}

export type GreenhouseDataHook = ReturnType<typeof useGreenhouseData>;
