# Design

## Context

- Punto de partida: cambio `bootstrap-bonsai-demo` aplicado (SPA React 19 + Vite + TS + Router, tema original en `public/theme/`, `bonsai-store` v1 con seed mínimo, Home esqueleto y Header/Footer básicos).
- Referencia de solo lectura: `../realestate/realestate/index.html` (secciones y markup) y `css/styles.css` (estilos que no se editan).
- Este cambio corresponde a la **Fase 1** de `docs/plan-bonsai-demo.md` y su regla de oro: copia fiel tipo espejo.

## Goals / Non-Goals

**Goals**
- Home completa visualmente equivalente al template Homzen usando el mismo markup y clases, con contenido de bonsáis desde IndexedDB.
- Comportamientos interactivos reescritos en React/TS nativo; Swiper vendor conservado.
- Seed ampliado (productos, categorías, reseñas, guías, contenido editorial) con actualización idempotente por `SEED_VERSION`.
- Responsive fiel en 360/768/1440 sin scroll horizontal.

**Non-Goals**
- Catálogo funcional, detalle, carrito, favoritos, checkout, auth/admin (fases 2–3).
- Contenido completo de guías (`/guias` y `/guias/:slug` quedan como vistas provisionales estilizadas que luego implementa Fase 4; `/catalogo` idem hasta Fase 2).
- Self-hosting de fuentes, WebP y auditoría a11y completa (Fase 4).

## Decisions

### D1. Mapa de secciones a componentes

Cada sección se aísla en `src/components/home/` conservando el wrapper y clases del original; el orden en `HomePage` replica `index.html`:

| Sección template (clase raíz) | Componente | Datos |
|---|---|---|
| Hero + form (`section.flat-slider.home-1`, `flat-tab-form`) | `HeroSlider` + `SearchForm` | `meta.content.hero`, `categories` |
| Recommended + tabs (`flat-section.flat-recommended`, `flat-tab-recommended`) | `FeaturedTabs` | `products` (`featured`) por `categoryId` |
| Locations (`flat-section-v3.flat-location.bg-surface`, `.tf-sw-location`) | `CategoriesSlider` | `categories` |
| Services + counter (`flat-service`, `flat-counter.tf-counter`) | `ServicesCounters` | `meta.content.services`, `counters` |
| Benefits (`flat-section.flat-benefit.bg-surface`) | `BenefitsSection` | `meta.content.benefits` |
| Top Properties (`flat-section.flat-property`) | `CollectionSection` | `products` (colección/destacados) |
| Testimonial (`flat-section-v3.bg-surface.flat-testimonial`, `.tf-sw-testimonial`) | `TestimonialsSlider` | `reviews` (featured) |
| Agents (`flat-section.flat-agents`) | `TeamSection` | `meta.content.team` |
| Latest news (`flat-section-v3.flat-latest-new.bg-surface`, `.flat-blog-item`) | `NewsSection` | `articles` (3 recientes) |
| Partner (`flat-section-v4.flat-partner`, `.tf-sw-partner`) | `PartnersSlider` | `meta.content.partners` |
| Footer + newsletter (`footer.footer`) | `Footer` | `settings`, `meta.content.contact` |

- Los textos editoriales (servicios, beneficios, equipo, partners, hero slides) viven en `src/seed/content.json` y se persisten en `meta` con clave `content` durante el seed; no se hardcodean en componentes.
- Los enlaces a secciones aún no implementadas (`/catalogo`, `/guias`, `/guias/:slug`) apuntan a rutas reales con una vista provisional estilizada para no caer en la 404; se sustituyen en Fases 2 y 4.

### D2. Seed ampliado sin cambiar el esquema

- `SEED_VERSION` pasa a `2026-12-24.3` (constante en `src/seed/index.ts`).
- `products.json`: se conservan los 30 productos (6 por categoría) sembrados en Fase 0 con todos los campos del tipo `Product`; `images` apunta a `/images/bonsai/<archivo>`; `priceCents` entero; `categoryId` existe en `categories`.
- `categories.json`: 5 categorías (`interior`, `exterior`, `shohin`, `cascada`, `bosque`) con `order`.
- `reviews.json`: 6 reseñas con `productId` válido, `rating`, `text`, `author`, `date`, `featured: 1` para el slider.
- `articles.json`: 3 guías en español con `slug`, `title`, `excerpt`, `image`, `publishedAt`, `category` y `body` estructurado (aunque el detalle completo se renderiza en Fase 4).
- `content.json`: hero slides (2–3), services (4), counters (3–4), benefits (4), team (4), partners (5), contacto.
- `seedIfNeeded(db)` mantiene la transacción única `readwrite` sobre `products`, `categories`, `reviews`, `articles`, `meta`; hace `put` por `id`/`slug`/`code` y conserva registros de usuario con otros ids. Los stores de usuarios/pedidos no se tocan.
- Repositorios nuevos: `reviewsRepository.listFeatured()`, `articlesRepository.listPublished()`, `metaRepository.getContent()`.

### D3. Swiper vendor

- Se copia `js/swiper-bundle.min.js` del template a `public/theme/js/swiper-bundle.min.js` y se carga en `index.html` con `<script src="/theme/js/swiper-bundle.min.js" defer></script>` (antes del módulo, no bloquea el render).
- Hook `useSwiper(selector, options)` tipa `window.Swiper` y crea la instancia en `useEffect` leyendo `data-preview-lg|md|sm`, `data-space`, `data-loop`, `data-centered` del markup para replicar las opciones de `js/carousel.js` (autoplay, `spaceBetween`, `slidesPerView`, `centeredSlides`, `loop`, `navigation`, `pagination`). En cleanup llama `destroy(true, true)`.
- Los sliders se inicializan después de cargar los datos del seed (los slides existen en el DOM). Si `window.Swiper` no está disponible, el CSS de Swiper deja los slides visibles en fila (fallback sin romper layout ni lanzar errores).

### D4. Comportamientos nativos

- **Preloader:** se renderiza el markup `.preload.preload-container`; se oculta al completar la carga inicial (`load` + estado `ready` del seed) con un máximo de 1500 ms; luego se desmonta. `prefers-reduced-motion` lo oculta sin animación.
- **Header fijo:** en `Header`, `useEffect` escucha `scroll` con `requestAnimationFrame` y alterna `is-fixed` en el `<header className="main-header fixed-header">` (clase que ya usa el CSS del template en `.main-header.header-fixed.is-fixed`/`.sticky-header`), reservando el espacio con un spacer de la altura del header para evitar salto.
- **Menú móvil:** se aplica `mobile-menu-visible` al `<body>` al abrir (mecanismo que espera el CSS original) y se retira al cerrar por botón, backdrop, Escape o cambio de ruta. Los submenús se manejan con estado `open` por ítem.
- **Tabs:** estado React `activeTab`; markup `nav-tab-item`, `nav-link-item` con `role="tab"`, `aria-selected`, `aria-controls`, panel `role="tabpanel"`; navegación con flechas/Home/End además de clic.
- **Modales:** portal a `document.body` con `.modal.fade` + `.show` y backdrop `.modal-backdrop.fade.show`; clase adicional `.is-open` y CSS mínimo en `src/styles/native.css` para `display:block` y opacidad (Bootstrap CSS base no incluye el JS). Focus trap, Escape y retorno de foco en un hook `useDialog`.
- **Animaciones scroll:** componente `Reveal` / hook `useReveal` con `IntersectionObserver` que agrega las clases de `animate.css` usadas en el template (`fadeInUpSmall`, `fadeIn`) a los elementos `[data-animate]`; por defecto los elementos son visibles si no hay observer o si `prefers-reduced-motion: reduce`.
- **Contadores:** `useCountUp` con `IntersectionObserver` + `requestAnimationFrame`, ejecuta una sola vez.
- **Botón volver arriba y barra de progreso:** escucha scroll, muestra `progress-wrap` con SVG original y hace `scrollTo({top:0, behavior:'smooth'})`.
- **Range de precio:** `<input type="range">` controlados con doble pulgar visual (dos inputs superpuestos estilizados con variables del tema) y `aria-label`; CSS mínimo en `src/styles/native.css`. Sin noUiSlider.
- **Selects:** `<select>` nativos con clase del template y estilos de `styles.css` cuando existan; sin nice-select.

### D5. Buscador del hero y navegación

- `SearchForm` mantiene estado local (`category`, `min`, `max`, `difficulty`, `q`); los rangos se expresan en USD enteros (step 10) y se envían como `min`/`max` en USD al query string de `/catalogo` (Fase 2 los convierte a centavos). En Fase 1 `/catalogo` es placeholder estilizado que muestra el filtro recibido y un aviso de “próximamente”.
- Los links internos usan `<Link>` de React Router; los menús desplegables del header se simplifican a los ítems del demo (Inicio, Catálogo, Guías, Nosotros, Contacto) con el mismo markup `navigation clearfix`, sin submenús de inmuebles.

### D6. Imágenes de la Fase 1

- Producir las imágenes editoriales que falten en `public/images/bonsai/` (o subcarpetas): hero (2–3), equipo (4, retratos/avatares), guías (3) y, si se dispone de generación por IA, reemplazos fotográficos opcionales para los productos; las 5 categorías reutilizan las 30 ilustraciones ya existentes del seed. Mantener nombres `slug.webp`/`.jpg` según salida y proporciones del template (tarjeta `homeya-box` ~ 4:3; hero ancho completo; categoría vertical como `location`).

### D7. Verificación

- `npm run typecheck`, `npm run build`, `npm run preview` + Firefox: Network sin 404 de `/theme/*` ni `/images/bonsai/*`; sin scripts jQuery/Bootstrap/WOW; secciones visibles en orden; tabs, menú móvil, modal, contadores y sliders funcionando; 360/768/1440 sin scroll horizontal; `openspec validate port-home-theme`.

## Risks / Trade-offs

- **Sliders con Swiper vendor fuera de React:** se encapsulan en un hook con cleanup para evitar instancias huérfanas en navegación; si falla la carga del script, el layout conserva los slides en fila.
- **Animaciones CSS con `opacity:0` inicial:** si el observer falla, el contenido quedaría invisible; mitigación: las clases de ocultamiento inicial solo se aplican cuando el JS está listo y hay observer, y `prefers-reduced-motion` muestra todo.
- **CSS adicional para modales/range:** se limita a un archivo `src/styles/native.css` con selectores nuevos o estados no cubiertos, sin redefinir clases del template.
- **Volumen de imágenes generadas:** puede afectar el peso inicial; en Fase 4 se convierte a WebP y lazy-load.
- **Fuentes remotas Google Fonts:** se mantiene la dependencia de red; documentado desde Fase 0.
