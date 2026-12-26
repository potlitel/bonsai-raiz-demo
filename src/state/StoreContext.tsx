import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
}

interface StoreState {
  status: StoreStatus;
  error: string | null;
  products: Product[];
  categories: Category[];
  reviews: Review[];
  articles: Article[];
  content: HomeContent | null;
  settings: Settings | null;
  repositories: BoundRepositories | null;
  db: IDBDatabase | null;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<StoreState>({
    status: 'loading',
    error: null,
    products: [],
    categories: [],
    reviews: [],
    articles: [],
    content: null,
    settings: null,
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
        const [products, categories, reviews, articles, content, settings] = await Promise.all([
          productsRepository.list(db),
          categoriesRepository.list(db),
          reviewsRepository.listFeatured(db),
          articlesRepository.listPublished(db),
          metaRepository.getContent(db),
          metaRepository.getSettings(db),
        ]);
        if (cancelled) {
          db.close();
          return;
        }
        setState({
          status: 'ready',
          error: null,
          products,
          categories,
          reviews,
          articles,
          content: content ?? null,
          settings,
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
      try {
        db?.close();
      } catch {
        // Nada que cerrar.
      }
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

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
    }),
    [state, retry],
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
