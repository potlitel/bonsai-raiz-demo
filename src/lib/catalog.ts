import type { Category, Difficulty, Product, ProductQueryFilters, ProductSort } from '../types';

export const PAGE_SIZE = 9;

export const SORT_OPTIONS: ReadonlyArray<{ value: ProductSort; label: string }> = [
  { value: 'relevancia', label: 'Relevancia' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'novedades', label: 'Novedades' },
];

export const DIFFICULTY_VALUES: readonly Difficulty[] = [
  'principiante',
  'intermedio',
  'avanzado',
];

export const DIFFICULTY_OPTIONS: ReadonlyArray<{ value: Difficulty | ''; label: string }> = [
  { value: '', label: 'Cualquier dificultad' },
  { value: 'principiante', label: 'Principiante' },
  { value: 'intermedio', label: 'Intermedio' },
  { value: 'avanzado', label: 'Avanzado' },
];

export interface CatalogQueryState {
  category: string;
  minUsd: number | null;
  maxUsd: number | null;
  difficulty: Difficulty | '';
  inStockOnly: boolean;
  q: string;
  sort: ProductSort;
  page: number;
}

export interface CatalogFilterPatch {
  category?: string;
  min?: number | null;
  max?: number | null;
  difficulty?: Difficulty | '';
  inStockOnly?: boolean;
  q?: string;
}

export function parseCatalogSearchParams(params: URLSearchParams): CatalogQueryState {
  const category = params.get('category')?.trim() ?? '';

  const parseUsd = (key: string): number | null => {
    const raw = params.get(key);
    if (raw === null || raw.trim() === '') return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) return null;
    return Math.round(value);
  };

  const difficultyRaw = params.get('difficulty')?.trim() ?? '';
  const difficulty = (DIFFICULTY_VALUES as readonly string[]).includes(difficultyRaw)
    ? (difficultyRaw as Difficulty)
    : '';

  const sortRaw = params.get('sort')?.trim() ?? '';
  const sort = SORT_OPTIONS.some((option) => option.value === sortRaw)
    ? (sortRaw as ProductSort)
    : 'relevancia';

  const parsedPage = Number.parseInt(params.get('page') ?? '', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1;

  return {
    category,
    minUsd: parseUsd('min'),
    maxUsd: parseUsd('max'),
    difficulty,
    inStockOnly: params.get('stock') === '1',
    q: params.get('q')?.trim() ?? '',
    sort,
    page,
  };
}

export function buildProductQueryFilters(
  query: CatalogQueryState,
  categories: Category[],
): ProductQueryFilters {
  const matchedCategory = query.category
    ? categories.find((category) => category.slug === query.category)
    : undefined;
  const categoryId = query.category
    ? (matchedCategory?.id ?? `__categoria-desconocida__:${query.category}`)
    : undefined;

  return {
    categoryId,
    minCents: query.minUsd !== null ? Math.round(query.minUsd * 100) : undefined,
    maxCents: query.maxUsd !== null ? Math.round(query.maxUsd * 100) : undefined,
    difficulty: query.difficulty || undefined,
    inStockOnly: query.inStockOnly || undefined,
    q: query.q || undefined,
    sort: query.sort,
  };
}

export function catalogPriceBounds(products: Product[]): { min: number; max: number } {
  const maxCents = products.reduce((max, product) => Math.max(max, product.priceCents), 0);
  if (maxCents <= 0) return { min: 0, max: 2000 };
  const max = Math.max(100, Math.ceil(maxCents / 10000) * 100);
  return { min: 0, max };
}

export function hasActiveCatalogFilters(query: CatalogQueryState): boolean {
  return Boolean(
    query.category ||
      query.minUsd !== null ||
      query.maxUsd !== null ||
      query.difficulty ||
      query.inStockOnly ||
      query.q,
  );
}
