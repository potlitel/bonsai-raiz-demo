import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { isIndexedDbAvailable, openDb } from '../db/database';
import {
  articlesRepository,
  bindRepositories,
  categoriesRepository,
  DEFAULT_SETTINGS,
  metaRepository,
  productsRepository,
  reviewsRepository,
  type BoundRepositories,
} from '../db/repositories';
import { seedIfNeeded } from '../db/seed';
import type { Article, Category, HomeContent, Product, Review, Settings } from '../types';

export type StoreStatus = 'loading' | 'ready' | 'error';

interface StoreData {
  products: Product[];
  categories: Category[];
  reviews: Review[];
  articles: Article[];
  content: HomeContent | null;
  settings: Settings;
}

interface StoreContextValue {
  status: StoreStatus;
  error: string | null;
  products: Product[];
  categories: Category[];
  reviews: Review[];
  articles: Article[];
  content: HomeContent | null;
  settings: Settings;
  repositories: BoundRepositories | null;
  db: IDBDatabase | null;
  retry: () => void;
  refresh: () => Promise<void>;
}

interface StoreState extends StoreData {
  status: StoreStatus;
  error: string | null;
  repositories: BoundRepositories | null;
  db: IDBDatabase | null;
}

const StoreContext = createContext<StoreContextValue | null>(null);

/** Carga las superficies públicas: solo productos y guías publicados. */
async function loadStoreData(db: IDBDatabase): Promise<StoreData> {
  const [products, categories, reviews, articles, content, settings] = await Promise.all([
    productsRepository.list(db),
    categoriesRepository.list(db),
    reviewsRepository.listFeatured(db),
    articlesRepository.listPublished(db),
    metaRepository.getContent(db),
    metaRepository.getSettings(db),
  ]);
  return {
    products,
    categories,
    reviews,
    articles,
    content: content ?? null,
    settings,
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const dbRef = useRef<IDBDatabase | null>(null);
  const [state, setState] = useState<StoreState>({
    status: 'loading',
    error: null,
    products: [],
    categories: [],
    reviews: [],
    articles: [],
    content: null,
    settings: DEFAULT_SETTINGS,
    repositories: null,
    db: null,
  });

  useEffect(() => {
    let cancelled = false;
    let db: IDBDatabase | null = null;

    setState((previous) => ({
      ...previous,
      status: 'loading',
      error: null,
      repositories: null,
      db: null,
    }));

    const load = async () => {
      try {
        if (!isIndexedDbAvailable()) {
          throw new Error('IndexedDB no está disponible en este navegador.');
        }
        db = await openDb();
        if (cancelled) {
          db.close();
          return;
        }
        await seedIfNeeded(db);
        const repositories = bindRepositories(db);
        const data = await loadStoreData(db);
        if (cancelled) {
          db.close();
          return;
        }
        dbRef.current = db;
        setState({
          status: 'ready',
          error: null,
          ...data,
          repositories,
          db,
        });
      } catch (error) {
        if (cancelled) {
          return;
        }
        try {
          db?.close();
        } catch {
          // La base pudo no haberse abierto.
        }
        setState((previous) => ({
          ...previous,
          status: 'error',
          error:
            error instanceof Error
              ? error.message
              : 'Error desconocido al abrir el almacenamiento local.',
          repositories: null,
          db: null,
        }));
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (dbRef.current === db) dbRef.current = null;
      try {
        db?.close();
      } catch {
        // Nada que cerrar.
      }
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  /** Repite las consultas públicas sobre la misma conexión abierta. */
  const refresh = useCallback(async () => {
    const database = dbRef.current;
    if (!database) return;
    const data = await loadStoreData(database);
    setState((previous) =>
      previous.db === database
        ? { ...previous, ...data, status: 'ready', error: null }
        : previous,
    );
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      status: state.status,
      error: state.error,
      products: state.products,
      categories: state.categories,
      reviews: state.reviews,
      articles: state.articles,
      content: state.content,
      settings: state.settings ?? DEFAULT_SETTINGS,
      repositories: state.repositories,
      db: state.db,
      retry,
      refresh,
    }),
    [state, retry, refresh],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore debe usarse dentro de StoreProvider');
  }
  return context;
}
