# Tasks

## 1. Guías de cuidado

- [x] 1.1 Extender el seed (`SEED_VERSION` nuevo) con 3 guías completas en `articles.json` usando `body` estructurado (`[{ heading?, paragraphs: string[] }]`), fechas `publishedAt` ISO, categoría, extracto e imágenes en `/images/bonsai/guias/`; añadir `articlesRepository.listPublished()` (excluye `publishedAt` nulo y ordena descendente), `getBySlug` y `listRelated`. Verificar: `articles.count === 3` en base nueva; un artículo con `publishedAt: null` no aparece en el listado; `npm run typecheck`.
- [x] 1.2 Implementar `GuidesPage` en `/guias` con grilla de tarjetas `flat-blog-item` (imagen, título, extracto, fecha formateada en español, categoría), estado vacío estilizado y enlace desde Home/Footer. Verificar: `/guias` lista las 3 guías y cada tarjeta navega a `/guias/<slug>`; vaciar `articles` manualmente y recargar muestra el estado vacío sin errores.
- [x] 1.3 Implementar `GuideDetailPage` en `/guias/:slug` renderizando título, portada, fecha, categoría, cuerpo estructurado de forma segura (sin `dangerouslySetInnerHTML`), artículos relacionados y hasta 3 productos recomendados con `BonsaiCard`; slug inexistente muestra “Guía no encontrada” estilizada con enlace a `/guias`. Verificar: abrir cada guía desde Home y desde `/guias` funciona; slug inválido no lanza errores; el HTML del cuerpo no interpreta etiquetas ingresadas como texto malicioso.

## 2. Contacto y newsletter

- [x] 2.1 Implementar `leadsRepository` (`addNewsletter` con deduplicación por email normalizado, `addContact`) e integrar `NewsletterForm` en el footer con el markup `subscribe-form`/`subscribe-content`/`subscribe-msg`, validación de email y mensajes `notification_ok`/`notification_error` en español. Verificar: suscribir `ana@example.com` crea un lead `newsletter`; reenviar el mismo email no duplica y muestra “ya suscripto”; email inválido muestra error y no guarda.
- [x] 2.2 Implementar `ContactForm` en la sección de contacto del Home (`#contacto`) con nombre, email y mensaje validados, guardando lead `type:'contact'` y mostrando confirmación que aclara que es un demo local; conectar el enlace “Contacto” del header/footer a `#contacto` o a la sección. Verificar: enviar el formulario crea el lead en `leads`; campos inválidos muestran errores junto al campo y no guardan; tras recargar el lead sigue en IndexedDB.

## 3. Transparencia del demo y textos legales

- [x] 3.1 Implementar `DemoBanner` en el layout (antes del header) con texto en español sobre datos locales y pedidos simulados, botón de cierre accesible y persistencia del descarte en `sessionStorage`; añadir aviso de pago simulado en `/checkout` si no está ya explícito. Verificar: primer acceso muestra el banner; al cerrarlo y recargar en la misma pestaña no reaparece; en una pestaña/sesión nueva vuelve a mostrarse; sin errores si `sessionStorage` está bloqueado.
- [x] 3.2 Implementar modal legal accesible con tres textos (`Términos del demo`, `Privacidad y datos locales`, `Almacenamiento local`) y conectar los enlaces del footer (`Terms of Services` → español) al modal; eliminar `href="#"` muertos del footer. Verificar: cada enlace abre el modal con su texto, se cierra con Escape/backdrop/botón y devuelve foco; ningún enlace del footer navega a una URL inexistente.

## 4. SEO por ruta y accesibilidad

- [x] 4.1 Implementar hook `usePageMeta` y aplicarlo en Home, Catálogo, Detalle, Carrito, Checkout, Pedido, Cuenta, Admin, Guías, Guía y 404, actualizando `document.title`, `meta description`, `canonical`, `og:title/description/type/url`; actualizar `index.html` con `lang="es"`, metadatos base y `theme-color`. Verificar: al navegar entre `/`, `/producto/<slug>` y `/guias` cambian título, description, canonical y `og:*` en el DOM; `lang="es"` presente; 404 tiene título propio.
- [x] 4.2 Añadir `SkipLink` + `<main id="main" tabIndex={-1}>`, estilos `:focus-visible` en `src/styles/a11y.css` y hook `useFocusTrap`; aplicarlo a modales, menú móvil y modal legal. Verificar: Tab como primer foco muestra y activa “Saltar al contenido”; el foco queda atrapado en modales y menú móvil, Escape cierra y devuelve foco; todos los controles muestran foco visible sin romper el layout.
- [x] 4.3 Revisar y completar accesibilidad de formularios, tabs y landmarks: `<label>`/`aria-label` en todos los campos, `aria-invalid`/mensajes de error anunciados, tabs con `role=tablist/tab/tabpanel` (reutilizar componente `Tabs`), un solo `h1` por página, `alt` descriptivo/decorativo, `header/nav/main/footer`; verificar con lector de pantalla básico o inspector de accesibilidad y navegación completa por teclado de Home → catálogo → detalle → carrito → checkout → cuenta/admin.

## 5. Rendimiento, estados y verificación integral

- [x] 5.1 Convertir las imágenes de `public/images/bonsai/` a WebP en tamaños adecuados (tarjetas ~800px, hero ~1600px, categorías ~600px, equipo ~300px, guías ~800px), actualizar el seed a las rutas `.webp` con `SEED_VERSION` nuevo y aplicar `width`/`height`, `loading="lazy"`, `decoding="async"` en imágenes fuera del primer viewport y prioridad alta en la primera imagen crítica. Verificar: no hay 404 de imágenes; en Network las imágenes bajo el pliegue se solicitan al hacer scroll; la proporción visual de tarjetas no cambia; `npm run build` reduce o mantiene el peso total de imágenes respecto a antes.
- [x] 5.2 Implementar `LoadingState`, `EmptyState` y `ErrorState` estilizados con el tema y aplicarlos a Home, Catálogo, Detalle, Guías, Cuenta y Admin; añadir `retry()` en `StoreProvider`. Verificar: con `indexedDB.open` forzado a fallar, las vistas muestran error estilizado con “Reintentar” y la consola no tiene errores no capturados; con base sembrada y filtros sin resultados se ve el estado vacío correspondiente.
- [x] 5.3 Implementar code splitting con `React.lazy`/`Suspense` para las rutas pesadas y un fallback estilizado, manteniendo el CSS del tema global. Verificar: `npm run build` genera chunks separados; navegar entre rutas no muestra pantallas en blanco ni errores de consola; 360/768/1440 sin scroll horizontal.
- [x] 5.4 Ejecutar revisión integral en Firefox (360/768/1440): guías, contacto/newsletter, banner, legales, metadatos, teclado/foco, imágenes WebP lazy, estados; sin request 404 ni scripts prohibidos. Verificar: `npm run typecheck`, `npm run build`, `openspec validate content-and-polish` y checklist documentada; archivar el cambio tras aprobación del usuario con `openspec archive content-and-polish`.

## Workflow follow-up

- Con el demo "completo" listo para presentar, proponer `qa-deploy-commercial` para la Fase 5 (Playwright, Lighthouse, producción y guion comercial).
