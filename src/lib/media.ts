export const LOCAL_IMAGE_PREFIX = '/images/bonsai/';

const LOCAL_IMAGE_RE =
  /^\/images\/bonsai\/(?:[A-Za-z0-9][A-Za-z0-9_-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|avif|svg)$/i;

export function normalizeImageRef(value: string): string {
  return value.trim();
}

/**
 * Solo se admiten rutas locales bajo `/images/bonsai/` y URLs absolutas
 * `http(s)://`. Se rechazan valores vacíos, `data:`, `blob:`, `javascript:`
 * y URLs mal formadas.
 */
export function validateImageRef(value: string): string | null {
  if (typeof value !== 'string') {
    return 'La imagen debe ser una ruta o URL válida.';
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Indica una imagen de la biblioteca o una URL http(s).';
  }
  if (/\s/.test(trimmed)) {
    return 'La imagen no puede contener espacios en la ruta o URL.';
  }
  const lower = trimmed.toLocaleLowerCase('es');
  if (lower.startsWith('data:') || lower.startsWith('blob:') || lower.startsWith('javascript:')) {
    return 'No se admiten imágenes data:, blob: ni javascript:. Usa una ruta de la biblioteca o una URL http(s).';
  }
  if (trimmed.startsWith(LOCAL_IMAGE_PREFIX)) {
    if (trimmed.includes('..') || trimmed.includes('//')) {
      return 'La ruta de la biblioteca no es válida.';
    }
    if (!LOCAL_IMAGE_RE.test(trimmed)) {
      return 'La ruta debe apuntar a una imagen dentro de /images/bonsai/.';
    }
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return 'Solo se admiten URLs http:// o https://.';
    }
    if (!url.hostname) {
      return 'La URL de la imagen no es válida.';
    }
    return null;
  } catch {
    return 'Escribe una ruta de la biblioteca (/images/bonsai/...) o una URL http(s) válida.';
  }
}

export function isAllowedImageRef(value: unknown): value is string {
  return typeof value === 'string' && validateImageRef(value) === null;
}

/** Valida que una referencia local termine en una extensión de imagen conocida. */
export function isLocalImageFile(path: string): boolean {
  return path.startsWith(LOCAL_IMAGE_PREFIX) && LOCAL_IMAGE_RE.test(path.trim());
}
