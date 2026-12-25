# Design

## Context

- Base: `bootstrap-bonsai-demo` + `port-home-theme` aplicados (Home espejo, seed ampliado, Header/Footer con contadores placeholders, `/catalogo` y `/producto/:slug` aún provisionales).
- Referencia: `../realestate/realestate/index.html` (cards `homeya-box`, secciones de listado/detalle) y `css/styles.css`.
- Este cambio implementa la **Fase 2** del plan y las capabilities `catalog-browsing`, `product-detail`, `favorites`, `shopping-cart`, `commerce-toasts`.

## Goals / Non-Goals

**Goals**
- Catálogo con filtros/orden en URL y grilla `homeya-box` alimentada por IndexedDB.
- Detalle con galería, ficha, cuidados, relacionados y acciones de compra/favorito.
- Favoritos y carrito persistentes por propietario (`guest` o `u:<userId>`) con validación de stock y toasts estilizados.

**Non-Goals**
- Checkout, login/registro, pedidos, admin y fusión de carrito al iniciar sesión (Fase 3; esta fase deja los cimientos de propietario).
- Optimización WebP/lazy y metadatos SEO (Fase 4).

## Decisions

### D1. Catálogo: URL como fuente de verdad

- `CatalogPage` usa `useSearchParams` de React Router; el estado de filtros se deriva de la URL y cada cambio hace `setSearchParams` con `replace: true` (evita llenar el historial en cada tecla; el submit de búsqueda usa `push`).
- Params: `category` (slug de categoría), `min` y `max` (USD enteros, convertidos a centavos `Math.round(usd*100)`), `difficulty` (`principiante|intermedio|avanzado`), `stock` (`1` = solo disponibles), `q` (texto, case-insensitive, busca en `name`, `species`, `description`), `sort` (`relevancia|precio-asc|precio-desc|novedades`), `page` (página de 9 ítems; se omite si es 1).
- `productsRepository.query(filters)` hace `getAll()` del store y filtra/ordena en memoria (dataset demo ≤ centenas); la UI nunca toca IndexedDB. Orden por defecto: `featured` desc, luego `createdAt` desc.
- Filtros UI: `<select>` categoría/dificultad/orden, dos `<input type="range">` de precio con límites desde el seed (0–2000 USD) y etiquetas de valor, checkbox de disponibilidad, input de búsqueda con debounce 250 ms, botón “Limpiar filtros”. Grid con `row` y columnas `col-xl-4 col-lg-6 col-md-6` como el template.
- Estado vacío: mensaje en español + botón limpiar; estado de carga: placeholders con clases del tema.

### D2. Detalle de producto

- Ruta `/producto/:slug`: `productsRepository.getBySlug(slug)`; si no existe → `ProductNotFound` estilizada con enlace a `/catalogo`. Al cambiar `slug`, se resetea la imagen activa y el scroll al inicio.
- Layout de dos columnas del template (galería + resumen) con ficha en `archive-bottom`/`meta-list` y sección de cuidados; galería principal + miniaturas (si `images.length > 1`), botones con `aria-label` y teclado.
- El stock se lee del producto; si `stock === 0`, badge “Agotado” y botón deshabilitado. Cantidad máxima = stock.
- Relacionados: `productsRepository.listRelated(product.categoryId, product.id, 4)`, tarjetas `BonsaiCard` reutilizadas (con prop `showQuickAdd`).
- `usePageMeta` se adelanta mínimamente si ya existe; el título se actualiza al nombre del producto (la versión completa de SEO es Fase 4).

### D3. Propietario y capa de estado

- `ownerId` helper en `src/state/owner.ts`: `session?.userId ? 'u:'+userId : 'guest'`. En Fase 2 la sesión no existe aún, por lo que `ownerId` es `guest`; en Fase 3 `AuthProvider` provee la sesión y `CartProvider`/`FavoritesProvider` recalculan al cambiar `ownerId`.
- `CartProvider` / `FavoritesProvider` exponen estado derivado (`items` con producto unido, `count`, `subtotalCents`, `isFavorite(id)`, operaciones async) y se montan dentro de `StoreProvider` (que provee productos y repositorios).
- Las mutaciones escriben primero en IndexedDB y luego actualizan el estado React; los errores se traducen a mensajes en español (p. ej. `STOCK_INSUFICIENTE`) y se emiten como `toast.error`.

### D4. Reglas de carrito y stock

- Clave `cartItems`: `${ownerId}:${productId}`; registro `{ id, ownerId, productId, qty, addedAt }`.
- `add(ownerId, productId, qty)` y `setQty(ownerId, productId, qty)` abren una transacción `readwrite` sobre `products` y `cartItems`, leen el producto y el ítem, validan `0 < qty <= product.stock`, y hacen `put`/`delete` (qty 0 elimina). Si el stock no alcanza, abortan y lanzan `StockError` con `available`.
- `remove(ownerId, productId)`: delega en `setQty(..., 0)`.
- Cálculo de subtotal: suma en centavos enteros `product.priceCents * item.qty`; formato con `Intl.NumberFormat('es', { style:'currency', currency:'USD' })` vía helper `formatUsd(cents)`.
- Si un producto del carrito fue eliminado o quedó sin stock, la página de carrito muestra advertencia y permite ajustar/eliminar; nunca rompe el render.
- Compra rápida en cards: `add(ownerId, id, 1)`; deshabilitada si `stock === 0`.

### D5. Favoritos

- Store `favorites`: clave `${ownerId}:${productId}`, `{ id, ownerId, productId, addedAt }`.
- `toggle(ownerId, productId)` en transacción `readwrite` lee la clave y hace `delete` o `put`; `list(ownerId)` usa índice `ownerId`.
- Corazón en tarjetas y detalle con `aria-pressed` y `stopPropagation` para no navegar; contador en Header con `FavoritesProvider.count`.

### D6. Toasts y estilos adicionales

- `ToastProvider` en `src/state/ToastContext.tsx`: cola de toasts `{ id, type: 'success'|'error'|'info', message }`, auto-cierre 3500 ms, cierre manual, portal fijo abajo a la derecha; contenedor `aria-live="polite"` y cada toast `role="status"`/`alert`.
- CSS en `src/styles/commerce.css`: clases nuevas `.bonsai-toast*`, `.bonsai-cart-*`, `.bonsai-gallery-*`, `.bonsai-filter-*`; usa variables/colores/fuentes del template y `border-radius`/sombras coherentes; no redefine clases existentes.
- Iconos con las clases `icon-*` de icomoon ya cargadas.

### D7. Verificación

- `npm run typecheck` / `npm run build`; pruebas manuales en Firefox: filtros + recarga + URL compartida, detalle/relacionados/slug inválido, favorito persiste, carrito persiste, límites de stock, toasts; 360/768/1440 sin scroll horizontal; `openspec validate catalog-detail-cart`.

## Risks / Trade-offs

- **Filtrado en memoria:** suficiente para el volumen demo; si el catálogo creciera se movería a índices/cursors de IDB sin cambiar la API del repositorio.
- **Precios en URL en USD:** se documenta la unidad; el redondeo a centavos usa `Math.round` y los cálculos posteriores son enteros.
- **Dependencia de Fase 3:** el `ownerId` ya está parametrizado para no reescribir carrito/favoritos al añadir auth; la fusión de `guest` se implementa en `checkout-account-admin` llamando a helpers de este cambio.
- **CSS adicional:** se acota a un archivo nuevo y nombres con prefijo `bonsai-` para no alterar la apariencia del template.
