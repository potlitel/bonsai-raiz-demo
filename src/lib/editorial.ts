import type {
  Article,
  ArticleBlock,
  ArticleStatus,
  Product,
  ProductStatus,
} from '../types';

export const PRODUCT_STATUSES: ProductStatus[] = ['borrador', 'publicado', 'archivado'];
export const ARTICLE_STATUSES: ArticleStatus[] = ['borrador', 'publicado'];

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  borrador: 'Borrador',
  publicado: 'Publicado',
  archivado: 'Archivado',
};

export const ARTICLE_STATUS_LABELS: Record<ArticleStatus, string> = {
  borrador: 'Borrador',
  publicado: 'Publicado',
};

export const SLUG_RE = /^[a-z0-9-]+$/;
export const ISO_DATE_RE =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

export function isProductStatus(value: unknown): value is ProductStatus {
  return typeof value === 'string' && (PRODUCT_STATUSES as string[]).includes(value);
}

export function isArticleStatus(value: unknown): value is ArticleStatus {
  return typeof value === 'string' && (ARTICLE_STATUSES as string[]).includes(value);
}

export function productStatusLabel(status: ProductStatus): string {
  return PRODUCT_STATUS_LABELS[status] ?? status;
}

export function articleStatusLabel(status: ArticleStatus): string {
  return ARTICLE_STATUS_LABELS[status] ?? status;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || !ISO_DATE_RE.test(trimmed)) return false;
  const ms = Date.parse(trimmed.length <= 10 ? `${trimmed}T00:00:00` : trimmed);
  return Number.isFinite(ms);
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function newId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && 'randomUUID' in globalThis.crypto) {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function derivedDate(value: unknown, fallback: string): string {
  return isValidIsoDate(value) ? value : fallback;
}

/**
 * Normaliza un producto v1 o v2 al modelo editorial actual.
 * Solo completa valores por defecto cuando faltan; no sobrescribe valores v2.
 */
export function migrateProductRecord(record: unknown, now: string = nowIso()): Product {
  if (!isPlainObject(record)) {
    throw new Error('El registro de producto no es un objeto válido.');
  }
  const status = record.status;
  if (status !== undefined && status !== null && !isProductStatus(status)) {
    throw new Error(`Estado de producto inválido: ${String(status)}.`);
  }
  const resolvedStatus: ProductStatus = status ?? 'publicado';
  const createdAt = isValidIsoDate(record.createdAt) ? record.createdAt : now;
  const updatedAt = derivedDate(record.updatedAt, createdAt);
  return {
    ...(record as unknown as Product),
    createdAt,
    updatedAt,
    status: resolvedStatus,
  };
}

/**
 * Normaliza una guía v1 o v2 al modelo editorial actual.
 * `publishedAt` se conserva (o queda `null` si faltaba en un borrador v2).
 */
export function migrateArticleRecord(record: unknown, now: string = nowIso()): Article {
  if (!isPlainObject(record)) {
    throw new Error('El registro de guía no es un objeto válido.');
  }
  const status = record.status;
  if (status !== undefined && status !== null && !isArticleStatus(status)) {
    throw new Error(`Estado de guía inválido: ${String(status)}.`);
  }
  const resolvedStatus: ArticleStatus = status ?? 'publicado';

  let publishedAt: string | null;
  if (record.publishedAt === undefined || record.publishedAt === null) {
    publishedAt = null;
  } else if (isValidIsoDate(record.publishedAt)) {
    publishedAt = record.publishedAt;
  } else {
    throw new Error(`Fecha de publicación inválida en la guía “${String(record.title ?? '')}”.`);
  }

  const createdAt = derivedDate(
    record.createdAt,
    publishedAt ?? now,
  );
  const updatedAt = derivedDate(record.updatedAt, createdAt);

  return {
    ...(record as unknown as Article),
    publishedAt,
    createdAt,
    updatedAt,
    status: resolvedStatus,
  };
}

/** Fecha segura para mostrar una guía (nunca null). */
export function articlePublishedDate(article: Pick<Article, 'publishedAt' | 'createdAt'>): string {
  return article.publishedAt ?? article.createdAt;
}

function timestamp(value: string | null | undefined): number {
  if (!value) return 0;
  const ms = Date.parse(value.length <= 10 ? `${value}T00:00:00` : value);
  return Number.isFinite(ms) ? ms : 0;
}

export function compareArticles(a: Article, b: Article): number {
  return (
    b.featured - a.featured ||
    timestamp(b.publishedAt) - timestamp(a.publishedAt) ||
    a.title.localeCompare(b.title, 'es')
  );
}

function isPublicArticle(article: Article): boolean {
  return article.status === 'publicado' && article.publishedAt !== null;
}

/** Orden público: solo publicadas con fecha, más recientes primero. */
export function comparePublishedArticles(a: Article, b: Article): number {
  return (
    timestamp(b.publishedAt) - timestamp(a.publishedAt) ||
    a.title.localeCompare(b.title, 'es')
  );
}

export function sortPublishedArticles(articles: Article[]): Article[] {
  return articles.filter(isPublicArticle).sort(comparePublishedArticles);
}

export function validateBlocksStructure(blocks: unknown): string | null {
  if (!Array.isArray(blocks)) return 'El cuerpo de la guía debe ser una lista de bloques.';
  for (const block of blocks) {
    if (!isPlainObject(block)) return 'La guía contiene un bloque inválido.';
    if (block.type !== 'paragraph' && block.type !== 'heading' && block.type !== 'list') {
      return 'La guía contiene un tipo de bloque no permitido.';
    }
    if (block.type === 'list') {
      if (
        !Array.isArray(block.items) ||
        block.items.some((item) => typeof item !== 'string')
      ) {
        return 'Cada bloque de lista debe contener una lista de textos.';
      }
    } else if (typeof block.text !== 'string') {
      return 'Los bloques de párrafo y encabezado deben contener un texto.';
    }
  }
  return null;
}

/** Devuelve los errores de contenido de bloques (publicación). */
export function validateArticleBlocksContent(blocks: ArticleBlock[]): string[] {
  const errors: string[] = [];
  const structureError = validateBlocksStructure(blocks);
  if (structureError) {
    errors.push(structureError);
    return errors;
  }
  if (blocks.length === 0) {
    errors.push('Agrega al menos un bloque de contenido.');
    return errors;
  }
  blocks.forEach((block, index) => {
    const label = `Bloque ${index + 1}`;
    if (block.type === 'paragraph' || block.type === 'heading') {
      if (!block.text || !block.text.trim()) {
        errors.push(`${label}: escribe el texto del bloque.`);
      }
    } else if (block.type === 'list') {
      const items = block.items ?? [];
      if (items.length === 0) {
        errors.push(`${label}: agrega al menos un ítem a la lista.`);
      } else if (items.some((item) => !item.trim())) {
        errors.push(`${label}: los ítems de la lista no pueden estar vacíos.`);
      }
    }
  });
  return errors;
}

export interface ArticleValidationOptions {
  requirePublishFields: boolean;
}

export interface ArticleValidationErrors {
  title?: string;
  slug?: string;
  excerpt?: string;
  image?: string;
  category?: string;
  author?: string;
  readTime?: string;
  blocks?: string;
  form?: string;
}

/**
 * Valida campos editoriales de una guía. Los borradores solo exigen título y
 * slug; las guías publicadas exigen metadatos completos y bloques válidos.
 */
export function validateArticleFields(
  article: Pick<
    Article,
    | 'title'
    | 'slug'
    | 'excerpt'
    | 'image'
    | 'category'
    | 'author'
    | 'readTime'
    | 'body'
    | 'status'
  >,
  options: ArticleValidationOptions = { requirePublishFields: article.status === 'publicado' },
): ArticleValidationErrors {
  const errors: ArticleValidationErrors = {};
  if (!article.title.trim()) errors.title = 'Escribe el título de la guía.';
  if (!SLUG_RE.test(article.slug)) {
    errors.slug = 'El slug solo puede contener letras minúsculas, números y guiones.';
  }
  if (!options.requirePublishFields) return errors;

  if (!article.excerpt.trim()) errors.excerpt = 'Escribe el extracto de la guía.';
  if (!article.image.trim()) {
    errors.image = 'Elige una imagen para la guía.';
  }
  if (!article.category.trim()) errors.category = 'Indica la categoría de la guía.';
  if (!article.author.trim()) errors.author = 'Escribe el autor de la guía.';
  if (!article.readTime || !article.readTime.trim()) {
    errors.readTime = 'Indica el tiempo de lectura.';
  }
  const blockErrors = validateArticleBlocksContent(article.body);
  if (blockErrors.length > 0) {
    errors.blocks = blockErrors[0];
  }
  return errors;
}

export function hasValidationErrors(errors: Record<string, unknown>): boolean {
  return Object.values(errors).some(Boolean);
}
