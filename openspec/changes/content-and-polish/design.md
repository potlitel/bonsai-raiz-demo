# Design

## Context

- Base: fases 0–3 aplicadas (MVP funcional con Home espejo, catálogo, detalle, carrito, auth, checkout, cuenta y admin).
- Referencia visual: secciones `flat-blog-item`, footer, modales y estilos de formularios de `styles.css`. La regla de oro espejo sigue vigente: solo CSS nuevo mínimo y aditivo.
- Este cambio implementa la **Fase 4** del plan: guías de cuidado, contacto/newsletter, transparencia del demo, SEO/accesibilidad y rendimiento de assets.

## Goals / Non-Goals

**Goals**
- Guías `/guias` y `/guias/:slug` completas desde `articles`, con 3 guías semilla en español.
- Newsletter del footer y contacto guardando leads reales en IndexedDB (demo).
- Banner “Demo local”, avisos de pago simulado y textos legales funcionales.
- Metadatos por ruta, accesibilidad por teclado/foco/ARIA y estados de carga/vacío/error.
- Imágenes WebP optimizadas con lazy loading y sin CLS.

**Non-Goals**
- Prerender/SSR, sitemap dinámico, analítica, PWA/offline, envío real de emails y tests E2E (Fase 5).

## Decisions

### D1. Guías de cuidado (`care-guides`)

- `routes`: `/guias` → `GuidesPage`, `/guias/:slug` → `GuideDetailPage`. Ambas bajo `StorefrontLayout`; reemplazan las vistas provisionales de Fase 1.
- Modelo `Article`: `{ id, slug, title, excerpt, image, publishedAt, category, readingMinutes?, body: Array<{ heading?: string; paragraphs: string[] }> }`. El cuerpo es estructura de datos (no HTML crudo); el render usa elementos semánticos (`<h2>`, `<p>`, `<ul>` si `bullets`), evitando `dangerouslySetInnerHTML`.
- `articlesRepository.listPublished()` ordena por `publishedAt` descendente excluyendo `publishedAt` nulo; `getBySlug(slug)`; `listRelated(slug, 2)`. Las guías relacionadas se muestran con `flat-blog-item`; productos recomendados con `BonsaiCard` (máx. 3 desde `meta.content.guideProducts` o productos destacados).
- `GuideDetailPage` con slug inexistente muestra vista “Guía no encontrada” estilizada + enlace a `/guias`.
- Seed de 3 guías: “Riego del bonsái: cuándo y cuánto”, “Poda básica para mantener la forma”, “Trasplante y sustrato: guía para principiantes”, con imágenes propias en `/images/bonsai/guias/`.

### D2. Contacto y newsletter (`contact-newsletter`)

- `NewsletterForm` en el footer reutiliza el markup `#subscribe-form`, `#subscribe-content`, `icon-left icon-mail`, `input#subscribe-email`, `button#subscribe-button`, `#subscribe-msg`; envía con `leadsRepository.addNewsletter(email)`: valida formato de email; busca leads `type:'newsletter'` con el mismo email (normalizado a minúsculas) y si existe devuelve “ya suscripto” sin crear otro; si no, guarda `{ id: uuid, type:'newsletter', email, createdAt }`. Feedback con el bloque `notification_ok`/`notification_error` del template (estilos ya presentes en `styles.css`).
- `ContactForm` en la sección de contacto de la Home (o bloque de footer) con nombre, email, mensaje y campo obligatorio; guarda `{ id, type:'contact', name, email, message, createdAt }` en `leads`. Muestra confirmación aclarando que el mensaje queda solo en este navegador. Validación en español con `aria-describedby`.
- `leadsRepository` usa `getAll()` para la deduplicación (volumen demo bajo).

### D3. Transparencia del demo (`demo-disclosure`)

- `DemoBanner`: barra superior dentro del layout (antes del header) con texto “Demo local: tus datos se guardan solo en este navegador. Los pedidos y pagos son simulados.”, botón de cierre con `aria-label`, persistencia del descarte en `sessionStorage` (`bonsai-demo-banner-dismissed`), clases nuevas `bonsai-demo-banner` con colores del tema. Si `sessionStorage` falla, el banner se muestra siempre sin romper.
- `/checkout`: bloque visible `.bonsai-demo-notice` antes del botón de confirmar (“Pago simulado: no ingreses datos reales de tarjeta”).
- Footer: enlaces legales funcionales (`Términos del demo`, `Privacidad y datos locales`, `Almacenamiento local`) que abren un modal nativo reutilizando el `Modal` accesible con texto en español; sin `href="#"` muertos.
- `README`/guion reflejan estas limitaciones (Fase 5).

### D4. Metadatos y accesibilidad (`route-metadata-accessibility`)

- Hook `usePageMeta({ title, description, path, image?, type? })` en `src/seo/usePageMeta.ts`: actualiza `document.title` con formato `<vista> · <settings.name>` (Home: `<settings.name> — Bonsáis`), `meta[name=description]` (crea si falta), `link[rel=canonical]` con `window.location.origin + path`, y `og:title`, `og:description`, `og:type`, `og:url` (crea/actualiza tags). En 404 usa “Página no encontrada”. `index.html`: `lang="es"`, `meta description` base, `theme-color`, `og:site_name`; sin cambiar el CSS.
- **Foco y teclado:** `SkipLink` como primer elemento enfocable que salta a `#main` (`<main id="main" tabIndex={-1}>`); estilos `:focus-visible` con outline visible usando el color primario del tema en `src/styles/a11y.css` (sin quitar outlines existentes). Hook `useFocusTrap(active, containerRef, onClose)` para modales, menú móvil y legal modal: guarda el elemento previo, mueve foco al primero enfocable, cicla Tab/Shift+Tab, cierra con Escape y devuelve foco al cerrar.
- **Tabs:** componente `Tabs` reutilizable con `role="tablist"`, `tab`/`tabpanel`, `aria-selected`, `aria-controls`, `id`, navegación ArrowLeft/Right/Home/End y activación automática; se usa en Home, cuenta y admin.
- **Formularios:** cada input con `<label htmlFor>` o `aria-label`; errores con `role="alert"`/`aria-live`; `aria-invalid` en campos con error; botones con `type` correcto.
- **Landmarks y headings:** un solo `<h1>` por página; `header`, `nav`, `main`, `footer`; imágenes informativas con `alt` en español (desde el nombre del producto/guía) y decorativas con `alt=""`. Los modales tienen `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
- El contenido de secciones de la Home mantiene el orden de headings del template (hero `h1`/`h2` según corresponda) sin duplicar `h1`.

### D5. Rendimiento y estados (`asset-performance-states`)

- **Imágenes:** convertir las imágenes de `public/images/bonsai/` a WebP con herramientas del sistema (p. ej. `cwebp`/ImageMagick `magick`; si no están disponibles, usar el mejor conversor disponible o dejar JPEG documentándolo) a tamaños acordes: tarjetas ~800px de ancho, hero ~1600px, categorías ~600px, equipo ~300px, guías ~800px. Actualizar el seed a las rutas `.webp` y generar `SEED_VERSION` nuevo. Conservar las originales solo si se usan como `srcSet`/fallback; si no, no incluirlas en el bundle público para no duplicar peso.
- **Carga:** `BonsaiCard` y tarjetas de guías/categorías emiten `width`, `height`, `loading="lazy"` y `decoding="async"` (excepto la primera fila del primer viewport, que usa `loading="eager"`/`fetchPriority="high"` cuando corresponda). El CSS del template ya fija alturas de contenedores; se verifica que no haya CLS perceptible.
- **Code splitting:** `React.lazy` + `Suspense` para rutas pesadas (`AdminPage`, `CheckoutPage`, `GuidesPage/GuideDetailPage`, `CatalogPage`, `ProductPage`), con fallback estilizado del tema. El CSS del tema sigue siendo global.
- **Estados:** componentes `LoadingState` (spinner/boxes del preloader o `.tf-loading` del tema), `EmptyState` (icono icomoon + mensaje + CTA) y `ErrorState` (mensaje + botón “Reintentar” que vuelve a ejecutar la carga). `StoreProvider` expone `status` y `retry()`; todas las vistas dependientes de datos los consumen.
- **Fuentes:** se mantiene `fonts.css` del template; se documenta como riesgo conocido la dependencia de Google Fonts (no se auto-hospeda en este cambio).

### D6. Verificación

- `npm run typecheck`, `npm run build`, `npm run preview` + Firefox: guías listado/detalle/slug inválido; newsletter y contacto crean leads y deduplican; banner se descarta por sesión; modales legales y foco atrapado; navegación completa por teclado; metadatos por ruta; imágenes WebP sin 404 con lazy; estados de error con IndexedDB bloqueado; 360/768/1440 sin scroll horizontal; `openspec validate content-and-polish`.

## Risks / Trade-offs

- **Metadatos solo en cliente:** los crawlers que no ejecutan JS verán los metadatos base; suficiente para el demo SPA (documentado) y compatible con un futuro prerender/Astro.
- **Conversión WebP:** si el conversor no está disponible en el entorno, se documenta y se mantienen JPEG con lazy loading (el objetivo de peso se reevalúa en Fase 5 con Lighthouse).
- **CSS de accesibilidad:** los estilos de foco deben ser visibles sin alterar la apariencia normal; se limitan a `:focus-visible` y al banner/skip link.
- **Code splitting:** puede introducir parpadeos en navegación; se usa `Suspense` con fallback mínimo y se prueba en 360/768/1440.
