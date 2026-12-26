import { useEffect } from 'react';
import { useStore } from '../state/StoreContext';

export interface PageMetaOptions {
  /** Título de la vista; si se omite se usa el formato de Home. */
  title?: string;
  description: string;
  /** Ruta canónica relativa al origen (ej. `/catalogo` o `/producto/ficus`). */
  path?: string;
  /** Imagen Open Graph/Twitter (relativa al origen o absoluta). */
  image?: string;
  /** Tipo Open Graph (`website`, `article`, `product`…). */
  type?: string;
  /** Evita indexar la vista (por ejemplo, 404). */
  noindex?: boolean;
}

function getOrCreateMeta(attr: 'name' | 'property', key: string): HTMLMetaElement {
  const selector = `meta[${attr}="${key}"]`;
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  return element;
}

function setMeta(attr: 'name' | 'property', key: string, content: string | null): void {
  const selector = `meta[${attr}="${key}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  if (content === null) {
    existing?.remove();
    return;
  }
  getOrCreateMeta(attr, key).setAttribute('content', content);
}

function getOrCreateCanonical(): HTMLLinkElement {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  return link;
}

function setCanonical(href: string | null): void {
  if (href === null) {
    document.head.querySelector('link[rel="canonical"]')?.remove();
    return;
  }
  getOrCreateCanonical().setAttribute('href', href);
}

function absoluteUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${value.startsWith('/') ? value : `/${value}`}`;
}

/**
 * Actualiza en cliente los metadatos de la vista actual: título, descripción,
 * canonical y Open Graph/Twitter básicos. Sin SSR, los crawlers sin JS ven los
 * metadatos base de `index.html`.
 */
export function usePageMeta({
  title,
  description,
  path,
  image,
  type = 'website',
  noindex = false,
}: PageMetaOptions): void {
  const { settings } = useStore();
  const brandName = settings.name;
  const formattedTitle = title ? `${title} · ${brandName}` : `${brandName} — Bonsáis`;

  useEffect(() => {
    document.title = formattedTitle;
    setMeta('name', 'description', description);
    setMeta('property', 'og:site_name', brandName);
    setMeta('property', 'og:title', formattedTitle);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', type);
    setMeta('name', 'twitter:title', formattedTitle);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : null);

    const resolvedPath =
      path ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
    const url = absoluteUrl(resolvedPath);
    setCanonical(url);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image ? absoluteUrl(image) : null);

    return () => {
      // La siguiente vista (o el layout) vuelve a escribir los metadatos; solo
      // limpiamos robots para no filtrar `noindex` entre rutas.
      if (noindex) {
        setMeta('name', 'robots', null);
      }
    };
  }, [brandName, description, formattedTitle, image, noindex, path, type]);
}
