# Tasks

## 1. Base de datos y estado de comercio

- [ ] 1.1 Implementar `productsRepository.query(filters)` (filtros por categoría, rango de precio en centavos, dificultad, stock, texto y ordenamientos `relevancia|precio-asc|precio-desc|novedades`), `getBySlug`, `listRelated` y `getByIds` en `src/db/repositories.ts`. Verificar: `npm run typecheck`; pruebas manuales desde la consola del navegador sobre `bonsai-store` devuelven resultados esperados y sin tocar IndexedDB desde componentes.
- [ ] 1.2 Crear helper `ownerId` (`guest` o `u:<userId>`) y repositorios `cartRepository` y `favoritesRepository` con operaciones transaccionales sobre `products`+`cartItems` (validación de stock, `put`/`delete`) y `favorites` (`toggle`, `listByOwner`). Verificar: `npm run typecheck`; tras agregar/cambiar cantidad, inspeccionar `cartItems` con clave `guest:<productId>` y comprobar que no se supera el stock ni se crean claves duplicadas.
- [ ] 1.3 Implementar `ToastProvider`/`useToast` con contenedor `aria-live`, `role="status"`/`alert`, auto-cierre 3500 ms y cierre manual, y `src/styles/commerce.css` con clases nuevas `.bonsai-*` usando los colores/tipografía del template. Verificar: dos acciones rápidas apilan toasts sin tapar el header; se cierran solos y manualmente; el estilo es coherente con el tema.
- [ ] 1.4 Implementar `CartProvider` y `FavoritesProvider` en `src/state/` conectados a los repositorios, exponiendo ítems unidos a productos, contadores, subtotal en centavos y operaciones async con errores de dominio (`StockError`). Verificar: `npm run typecheck`; la UI se actualiza tras cada operación y los providers no importan `idb`/IndexedDB directamente en componentes.

## 2. Catálogo

- [ ] 2.1 Implementar `CatalogPage` en `/catalogo` con grilla `row`/`col-xl-4 col-lg-6 col-md-6` de `BonsaiCard`, estado derivado de `useSearchParams` (`category`, `min`, `max`, `difficulty`, `stock`, `q`, `sort`, `page`) y paginación de 9 ítems con controles estilizados. Verificar: abrir `/catalogo?category=interior&sort=precio-asc` muestra los filtros aplicados y los resultados ordenados; recargar conserva todo; en 360/768/1440 la grilla responde como el template sin scroll horizontal.
- [ ] 2.2 Implementar controles de filtro (`CatalogFilters`: select de categoría, selects de dificultad, doble range de precio con `<input type="range">` accesible, checkbox disponibles, búsqueda con debounce 250 ms, botón limpiar) y `SortSelect`, sincronizando la URL con `setSearchParams`. Verificar: cada cambio actualiza la URL y los resultados; teclear en búsqueda no llena el historial; “Limpiar filtros” elimina los params de filtro y restaura el catálogo completo.
- [ ] 2.3 Implementar estados de carga, vacío y error del catálogo con clases del tema; el estado vacío explica que no hay coincidencias y ofrece limpiar filtros. Verificar: un filtro sin coincidencias (p. ej. `max=1`) muestra el estado vacío estilizado y el botón restaura el catálogo; no hay errores en consola.

## 3. Detalle de producto y relacionados

- [ ] 3.1 Implementar `ProductPage` en `/producto/:slug` con consulta por slug, galería principal + miniaturas accesibles, badges, categoría, precio y comparación, stock (`En stock`/`Agotado`), selector de cantidad nativo limitado por stock, ficha técnica (especie, edad, altura, maceta, dificultad), descripción y sección de cuidados; actualizar `document.title` al nombre. Verificar: abrir un producto del seed muestra todos los datos; cambiar a otro producto por enlace relacionado actualiza la ficha y resetea la galería; en 360/768/1440 no hay scroll horizontal.
- [ ] 3.2 Implementar slug inexistente como vista “Bonsái no encontrado” estilizada con enlace a `/catalogo`; implementar `listRelated` y sección de hasta 4 tarjetas `homeya-box` de la misma categoría excluyendo el actual (sin sección si no hay relacionados). Verificar: `/producto/no-existe` muestra la vista sin errores; los relacionados pertenecen a la misma categoría y navegan a su detalle.
- [ ] 3.3 Conectar `FavoriteButton` en tarjetas y detalle (corazón `aria-pressed`, sin disparar navegación en cards) y compra rápida en `BonsaiCard` (deshabilitada con stock 0). Verificar: alternar favorito actualiza `favorites` y el contador del header sin navegar; compra rápida suma 1 y muestra toast con el nombre; producto agotado no permite agregar.

## 4. Favoritos y carrito

- [ ] 4.1 Implementar `FavoritesProvider` consumido por Header (contador) y `FavoriteButton`; persistencia por `ownerId` y limpieza visual inmediata. Verificar: agregar/quitar favorito persiste tras recargar; en `favorites` la clave es `guest:<productId>` y existe índice `ownerId`; no se mezclan propietarios.
- [ ] 4.2 Implementar `CartPage` en `/carrito` con listado de ítems (imagen, nombre, precio unitario, `QuantityControl` con `-`/input/`+`, subtotal por línea), eliminar, subtotal general en centavos formateado en USD, advertencia por stock insuficiente si cambió y CTA “Ir al checkout” (placeholder estilizado en esta fase). Verificar: 2 unidades de 18500 + 1 de 4500 muestran `370,00 US$`, `45,00 US$` y `415,00 US$`; eliminar el último ítem deja estado vacío; recargar conserva los datos.
- [ ] 4.3 Integrar `CartProvider` en Header (badge de unidades) y en `ProductPage` (agregar con cantidad validada); implementar validación en `add`/`setQty` con `StockError` y toasts de éxito/error. Verificar: agregar 2 unidades actualiza badge y persiste; intentar superar el stock (input manipulado) muestra toast de error y no modifica `cartItems`; incrementar hasta el máximo deshabilita `+`.

## 5. Estilos y verificación integral de Fase 2

- [ ] 5.1 Añadir CSS mínimo aditivo en `src/styles/commerce.css` para galería, filtros, quantity control, toasts y botones de compra manteniendo las clases/markup del template y sin redefinir estilos existentes. Verificar: comparación visual de `homeya-box` con el template sin cambios de color/tipografía/medida; foco visible en controles.
- [ ] 5.2 Ejecutar verificación integral en Firefox (360/768/1440): flujo Home → filtro → detalle → favorito → carrito → recarga; sin errores de consola, sin requests 404 y sin scripts prohibidos. Verificar: `npm run typecheck`, `npm run build`, `openspec validate catalog-detail-cart` y checklist de pruebas manuales documentada.
- [ ] 5.3 Archivar el cambio tras aprobación del usuario con `openspec archive catalog-detail-cart`. Verificar: specs consolidadas en `openspec/specs/` y siguiente cambio `checkout-account-admin` listo para apply.

## Workflow follow-up

- Presentar al usuario el flujo navegar → filtrar → agregar al carrito persistido antes de archivar; luego aplicar `checkout-account-admin`.
