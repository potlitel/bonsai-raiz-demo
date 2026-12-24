# Proposal

## Why

Con el MVP funcional (Fases 0–3) el demo ya compra, pero para presentarlo como pieza comercial necesita contenido que sostenga la temática de bonsáis, transparencia sobre su naturaleza local, cumplimiento básico de accesibilidad/SEO y rendimiento de imágenes. Esta fase (Fase 4 del plan) completa las guías de cuidado, el contacto/newsletter demo, el banner de “Demo local”, textos legales, metadatos por ruta y optimización de assets sin romper la fidelidad visual del template.

## What Changes

- Implementar `/guias` con listado de artículos desde el store `articles` (título, extracto, imagen, fecha, categoría) y `/guias/:slug` con detalle, contenido, fecha, artículos relacionados y productos recomendados; seed de 3 guías completas en español. Publicar el enlace en Home y Footer.
- Implementar el formulario de newsletter del Footer y el formulario de contacto de la sección correspondiente para guardar `leads` en IndexedDB, con validación, estados de éxito/error y feedback en español; sin envío real de correos.
- Agregar un banner visible “Demo local” (descartable o persistente por sesión) que explique que los datos viven en este navegador y que los pedidos no llegan a una tienda real; incluir aviso de pago simulado en checkout y textos legales de demo en el Footer.
- Implementar metadatos por ruta (título, descripción, canonical, Open Graph/Twitter) con un hook `usePageMeta`; `lang="es"` en el documento y títulos específicos para Home, Catálogo, Producto, Guías, Carrito, Checkout, Cuenta, Admin y 404.
- Mejorar accesibilidad: skip link, focus visible, labels y `aria-*` en formularios, modales con `role="dialog"`, `aria-modal`, trampa de foco, cierre con Escape y retorno de foco, tabs y menú móvil operables por teclado, `alt` descriptivos y contraste sin alterar el tema.
- Optimizar imágenes de productos a WebP con tamaños adecuados, `loading="lazy"` y `decoding="async"` fuera del primer viewport, dimensiones/aspecto explícitos para evitar CLS; añadir estados de carga, vacío y error estilizados con el tema.
- **Fuera de alcance**: backend/Strapi, envío real de emails, analítica de terceros, PWA/offline avanzado, prerender/SSR y tests E2E automatizados (Fase 5).

## Capabilities

### New Capabilities

- `care-guides`: listado y detalle de guías de cuidado desde IndexedDB, con relacionados y manejo de slug inexistente.
- `contact-newsletter`: captura de leads desde newsletter y contacto en el store `leads` con validación y feedback.
- `demo-disclosure`: banner de demo local, avisos de pago simulado y textos legales visibles en la interfaz.
- `route-metadata-accessibility`: metadatos por ruta, semántica, teclado, foco y atributos ARIA sobre el markup del template.
- `asset-performance-states`: imágenes optimizadas y estados de carga/vacío/error estilizados.

### Modified Capabilities

- `home-mirror`: Latest news enlaza a `/guias/:slug` reales y la sección de contacto/newsletter persiste leads.
- `storefront-shell`: Footer con newsletter funcional, banner de demo y textos legales; enlaces de navegación completos.
- `catalog-browsing` y `product-detail`: estados de carga/vacío/error y metadatos de ruta.
- `static-spa-hosting`: el build incluye los metadatos actualizados por ruta en el cliente (sin prerender) y assets optimizados.

## Impact

- Páginas `GuidesPage`, `GuideDetailPage`; componentes `DemoBanner`, `NewsletterForm`, `ContactForm`, `Seo`/`usePageMeta`, `LoadingState`, `EmptyState`, `ErrorState`.
- `articlesRepository` y `leadsRepository` en `src/db/repositories.ts`; seed de guías ampliado.
- `public/images/bonsai/` con variantes WebP optimizadas; imágenes originales del template sin modificar.
- `src/styles/` con CSS mínimo/aditivo para banner, skip link, focus visible y estados si el tema no los cubre; sin rediseñar clases existentes.
- `index.html` con `lang="es"`, metadatos base y theme-color.
- Sin dependencias de runtime nuevas.
