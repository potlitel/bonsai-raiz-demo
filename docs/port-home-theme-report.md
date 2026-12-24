# Reporte — port-home-theme (Fase 1)

Fecha: 2026-12-24
Cambio OpenSpec: `port-home-theme` (schema `spec-driven`)

## Resumen

- Seed ampliado a `SEED_VERSION = "2026-12-24.3"`: 30 productos, 5 categorías, 6 reseñas,
  3 artículos y `meta.content` (hero, servicios, contadores, beneficios, equipo, partners y
  contacto).
- Home completa replicada con markup y clases del template Homzen y datos de IndexedDB:
  hero con buscador, destacados con tabs, categorías, servicios y contadores, beneficios,
  colección, testimonios, equipo, guías y partners.
- Comportamientos nativos en React/TS: preloader, header fijo con `is-fixed`, menú móvil
  (`mobile-menu-visible` al body), tabs accesibles, modales con foco atrapado y Escape,
  animaciones al scroll con `IntersectionObserver` (sin WOW.js), contadores con
  `useCountUp`, botón volver arriba con `progress-wrap`, rango de precio con
  `<input type="range">` y selects nativos.
- Swiper vendor del template copiado a `public/theme/js/swiper-bundle.min.js` y cargado
  con `defer`; hook `useSwiper` con opciones equivalentes a `js/carousel.js` y cleanup.
- Vistas provisionales estilizadas para `/catalogo`, `/guias` y `/guias/:slug`; la 404
  estilizada se mantiene.
- `src/styles/native.css` solo agrega clases/estados nuevos (modales, range, selects,
  slider del hero, preloader, reveal, logos textuales de partners).

## Checklist de revisión (preview local, Chromium)

Viewports: 360×800, 768×1024 y 1440×900.

- [x] `npm run typecheck` sin errores.
- [x] `npm run build` sin errores.
- [x] `openspec validate port-home-theme` sin errores.
- [x] Sin scroll horizontal en 360 (scrollWidth 345 ≤ 360) y 768 (753 ≤ 768).
- [x] Secciones de la Home en el orden del template (hero, destacados, categorías,
      servicios/contadores, beneficios, colección, testimonios, equipo, guías, partners).
- [x] En 360px el header muestra el botón hamburguesa y oculta los enlaces de escritorio.
- [x] Menú móvil abre con `mobile-menu-visible`, muestra el botón de cierre y cierra con
      Escape.
- [x] Tabs de destacados accesibles (`role=tablist/tab/tabpanel`, `aria-selected`):
      `Interior` filtra a Carmona y Ficus Retusa; `Exterior` a 4 tarjetas; `Todos` a 6.
- [x] Modal de login con `role="dialog"`, `aria-modal="true"`, foco inicial en el cierre
      y cierre con Escape.
- [x] Buscador del hero navega a `/catalogo?min=100&max=500` (filtros por defecto) y la
      vista provisional muestra los filtros recibidos.
- [x] Header cambia a `is-fixed` al hacer scroll; `progress-wrap` se activa.
- [x] Contadores animan al entrar en viewport (una sola vez).
- [x] Swiper inicializado en hero, categorías, testimonios y partners
      (`window.Swiper === 'function'`), sin scripts jQuery/Bootstrap/WOW en Network.
- [x] Seed en IndexedDB: products 30, categories 5, reviews 6, articles 3, `meta.content`
      presente y sin duplicados tras recargar.
- [x] Consola sin errores.
- [x] `/guias/:slug` renderiza la vista provisional estilizada.
- [ ] Revisión en Firefox (el entorno disponible usa Chromium en el panel de preview).
- [ ] Comparación visual lado a lado con el template original servido aparte.
- [ ] Archivado del cambio (pendiente de aprobación del usuario, tarea 5.3).

## Notas de fidelidad

- Las imágenes de equipo reutilizan retratos de personas del tema (`team-1..4.jpg`); hero y
  guías reutilizan fotos de bonsáis existentes para no introducir imágenes de inmuebles.
- Los logos SVG de partners del template se sustituyeron por logotipos textuales con el
  mismo tamaño de contenedor para no arrastrar marcas ajenas.
- El panel de filtros avanzados del hero se muestra en flujo (clase aditiva
  `bonsai-advanced-panel`) para que el rango de precio sea usable sin el toggle de
  Bootstrap JS.
