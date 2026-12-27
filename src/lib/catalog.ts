import type {
  AgeBand,
  Category,
  Difficulty,
  PotType,
  Product,
  ProductQueryFilters,
  ProductSort,
  SpeciesSlug,
} from '../types';
import { AGE_BANDS, POT_TYPES, SPECIES_SLUGS } from './productAttributes';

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
  age: AgeBand | '';
  heightMinCm: number | null;
  heightMaxCm: number | null;
  pot: PotType | '';
  species: SpeciesSlug[];
}

export interface CatalogFilterPatch {
  category?: string;
  min?: number | null;
  max?: number | null;
  difficulty?: Difficulty | '';
  inStockOnly?: boolean;
  q?: string;
  age?: AgeBand | '';
  heightMinCm?: number | null;
  heightMaxCm?: number | null;
  pot?: PotType | '';
  species?: SpeciesSlug[];
}

export function parseCatalogSearchParams(params: URLSearchParams): CatalogQueryState {
  const category = params.get('category')?.trim() ?? '';

  const parseNonNegativeInt = (key: string): number | null => {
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

  const ageRaw = params.get('age')?.trim() ?? '';
  const age = (AGE_BANDS as readonly string[]).includes(ageRaw) ? (ageRaw as AgeBand) : '';

  const potRaw = params.get('pot')?.trim() ?? '';
  const pot = (POT_TYPES as readonly string[]).includes(potRaw) ? (potRaw as PotType) : '';

  const species: SpeciesSlug[] = [];
  for (const entry of params.getAll('species')) {
    for (const part of entry.split(',')) {
      const slug = part.trim();
      if (!slug) continue;
      if (!(SPECIES_SLUGS as readonly string[]).includes(slug)) continue;
      if (!species.includes(slug as SpeciesSlug)) species.push(slug as SpeciesSlug);
    }
  }

  return {
    category,
    minUsd: parseNonNegativeInt('min'),
    maxUsd: parseNonNegativeInt('max'),
    difficulty,
    inStockOnly: params.get('stock') === '1',
    q: params.get('q')?.trim() ?? '',
    sort,
    page,
    age,
    heightMinCm: parseNonNegativeInt('heightMin'),
    heightMaxCm: parseNonNegativeInt('heightMax'),
    pot,
    species,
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

  let minAgeYears: number | undefined;
  let maxAgeYears: number | undefined;
  if (query.age === '6-9') {
    minAgeYears = 6;
    maxAgeYears = 9;
  } else if (query.age === '10-14') {
    minAgeYears = 10;
    maxAgeYears = 14;
  } else if (query.age === '15+') {
    minAgeYears = 15;
  }

  return {
    categoryId,
    minCents: query.minUsd !== null ? Math.round(query.minUsd * 100) : undefined,
    maxCents: query.maxUsd !== null ? Math.round(query.maxUsd * 100) : undefined,
    difficulty: query.difficulty || undefined,
    inStockOnly: query.inStockOnly || undefined,
    q: query.q || undefined,
    sort: query.sort,
    minAgeYears,
    maxAgeYears,
    minHeightCm: query.heightMinCm ?? undefined,
    maxHeightCm: query.heightMaxCm ?? undefined,
    potType: query.pot || undefined,
    speciesSlugs: query.species.length > 0 ? query.species : undefined,
  };
}

export function catalogPriceBounds(products: Product[]): { min: number; max: number } {
  const maxCents = products.reduce((max, product) => Math.max(max, product.priceCents), 0);
  if (maxCents <= 0) return { min: 0, max: 2000 };
  const max = Math.max(100, Math.ceil(maxCents / 10000) * 100);
  return { min: 0, max };
}

export function catalogHeightBounds(products: Product[]): { min: number; max: number } {
  const heights = products
    .map((product) => product.heightCm)
    .filter((height) => Number.isFinite(height) && height >= 0);
  if (heights.length === 0) return { min: 20, max: 60 };
  const min = Math.max(0, Math.floor(Math.min(...heights) / 10) * 10);
  const max = Math.max(min, Math.ceil(Math.max(...heights) / 10) * 10);
  return { min, max };
}

export function hasAdvancedCatalogFilters(query: CatalogQueryState): boolean {
  return Boolean(
    query.age ||
      query.heightMinCm !== null ||
      query.heightMaxCm !== null ||
      query.pot ||
      query.species.length > 0,
  );
}

export function hasActiveCatalogFilters(query: CatalogQueryState): boolean {
  return Boolean(
    query.category ||
      query.minUsd !== null ||
      query.maxUsd !== null ||
      query.difficulty ||
      query.inStockOnly ||
      query.q ||
      hasAdvancedCatalogFilters(query),
  );
}
