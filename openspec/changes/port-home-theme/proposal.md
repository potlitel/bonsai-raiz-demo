# Proposal

## Why

El walking skeleton de la Fase 0 demuestra que el tema Homzen carga en React y que IndexedDB persiste un seed mínimo, pero la Home todavía es un esqueleto. La Home original es la carta de presentación del template: si su composición, animaciones y responsive no se replican con fidelidad espejo, el demo pierde el valor visual que se quiere comercializar. Además, sus comportamientos dependen de jQuery, Bootstrap JS y WOW.js, que deben reescribirse en React/TS nativo.

Esta fase (Fase 1 del plan `docs/plan-bonsai-demo.md`) porta la Home completa del template Homzen a componentes React con el mismo markup, clases y CSS, la alimenta con datos de bonsáis desde IndexedDB y reemplaza los comportamientos jQuery por soluciones nativas, conservando Swiper como vendor del template.

## What Changes

- Ampliar el seed versionado (`SEED_VERSION` nuevo, conservando los 30 productos y 5 categorías ya sembrados en Fase 0) con reseñas de clientes, artículos de guías y contenido editorial de la Home (slides del hero, servicios, beneficios, equipo y partners) persistido en `meta`/`reviews`/`articles`; la actualización es idempotente y no pisa registros de usuario.
- Portar la Home completa con markup y clases originales: Hero slider con buscador, tabs de destacados (`homeya-box`), Locations/Categorías, Services, Benefits, Top Properties, Testimonials, Agents/equipo, Latest news, Partners y footer con newsletter.
- Reescribir en React/TS nativo los comportamientos del template: tabs, menú móvil, preloader, header fijo (corrigiendo el bug de `headerFixed()`), botón volver arriba, contadores con `IntersectionObserver`, animaciones al scroll con `IntersectionObserver` (sin WOW.js), modales con accesibilidad básica, slider de precio con `<input type="range">` nativo y selects nativos estilizados.
- Conservar Swiper vendor del template para los carruseles/sliders y registrarlo desde el tema copiado.
- Conectar el buscador del hero y los enlaces de secciones a las rutas del demo (`/catalogo?...`, `/guias`, etc.) según el mapa del plan.
- **Fuera de alcance**: catálogo con resultados y filtros funcionales, detalle de producto, carrito, favoritos, checkout, autenticación real, admin, contenido completo de guías y optimización WebP (fases siguientes). En esta fase `/catalogo` y `/guias` pueden mostrar una vista provisional estilizada.

## Capabilities

### New Capabilities

- `home-mirror`: Home completa réplica del template Homzen con todas sus secciones, markup y clases originales alimentadas por el seed de IndexedDB.
- `native-theme-behaviors`: comportamientos interactivos del tema reescritos en React/TS nativo (tabs, menú móvil, modales, preloader, header fijo, contadores, animaciones al scroll, range nativo) sin jQuery/Bootstrap JS/WOW.js, conservando Swiper.
- `home-responsive-fidelity`: fidelidad de layout y responsive espejo en 360px, 768px y 1440px sin scroll horizontal ni solapamientos.

### Modified Capabilities

- `local-data-store`: el seed ahora incluye reseñas, artículos y contenido editorial en `meta`; el esquema IndexedDB v1 no cambia.
- `storefront-shell`: el Header y el Footer dejan de tener enlaces placeholder y se cablean a las rutas/secciones del demo; el layout persiste en todas las rutas.

## Impact

- `src/components/home/*`, `src/components/layout/*` y `src/pages/HomePage.tsx` con las secciones portadas; `src/pages/PlaceholderPage.tsx` para rutas de fases siguientes si aplica.
- `src/seed/*.json` y `src/seed/index.ts` ampliados; `src/db/repositories.ts` suma `reviewsRepository`, `articlesRepository` y lectura de `meta.content`.
- `public/theme/js/swiper-bundle.min.js` (vendor original) copiado y cargado solo en las vistas que usan carrusel.
- `index.html` mantiene las hojas de estilo originales e incorpora el script vendor de Swiper.
- `public/images/bonsai/` amplía el set de imágenes (hero, categorías, productos, equipo, guías) manteniendo proporciones y recortes del template.
- Sin nuevas dependencias de runtime (solo React y React Router); Swiper se carga como vendor estático del template.
