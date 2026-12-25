# Proposal

## Why

Con la Home replicada y el seed poblado, el visitante necesita recorrer el catálogo, inspeccionar cada bonsái y comenzar a comprar. Sin una capa de navegación y carrito persistente el demo sigue siendo una vidriera estática. Esta fase (Fase 2 del plan) habilita el flujo comercial básico completamente en cliente sobre IndexedDB: navegar → filtrar → ver detalle → guardar favoritos → agregar al carrito, todo sobreviviendo recargas.

## What Changes

- Implementar `/catalogo` con grilla de tarjetas `homeya-box`, filtros por categoría, rango de precio, dificultad, disponibilidad y búsqueda por texto, más ordenamiento (relevancia, precio ascendente/descendente, novedades). Todo el estado de filtros y orden se sincroniza con los query params de la URL y se restaura al compartir/recargar.
- Implementar `/producto/:slug` con galería de imágenes, badges, precio en USD, stock disponible, selector de cantidad nativo, ficha (especie, edad, altura, maceta, dificultad), sección de cuidados, botón de favorito, agregar al carrito y productos relacionados.
- Implementar favoritos persistentes en el store `favorites` para invitado (`guest`) y usuario (`u:<id>`), con corazón en tarjetas y detalle y contador en el header.
- Implementar carrito persistente en `cartItems` con validación de stock al agregar y cambiar cantidades, controles de cantidad nativos, eliminación de ítems, subtotal formateado en USD, estado vacío estilizado y toasts con apariencia del template.
- Conectar las cards del home y del catálogo, la búsqueda del hero y el header con las rutas y acciones del flujo; agregar rápida al carrito desde las tarjetas.
- **Fuera de alcance**: checkout, autenticación, pedidos, admin, fusión de carrito al iniciar sesión (Fase 3), contenido completo de guías y optimizaciones de rendimiento (Fase 4).

## Capabilities

### New Capabilities

- `catalog-browsing`: catálogo filtrable y ordenable con estado en la URL, paginado/“cargar más” y estados vacío/error estilizados.
- `product-detail`: página de detalle de producto con galería, stock, ficha técnica, cuidados, favorito, agregar al carrito y relacionados.
- `favorites`: favoritos persistentes por propietario en IndexedDB con feedback visual y contador.
- `shopping-cart`: carrito persistente con validación de stock, subtotal y feedback (toasts y badge).
- `commerce-toasts`: notificaciones efímeras con estilos del template para acciones de carrito y favoritos.

### Modified Capabilities

- `storefront-shell`: el Header muestra contadores reales de carrito y favoritos; `/catalogo` y `/producto/:slug` dejan de ser placeholders.
- `home-mirror`: las tarjetas y el buscador del hero navegan a rutas y query params reales del catálogo y del detalle.

## Impact

- Nuevas páginas `CatalogPage`, `ProductPage`, `CartPage`; componentes `CatalogFilters`, `SortSelect`, `ProductGallery`, `QuantityControl`, `ToastHost`, `FavoriteButton`.
- Nuevos repositorios en `src/db/repositories.ts`: `cartRepository`, `favoritesRepository` y consultas de productos con filtros.
- Contextos `CartProvider` y `FavoritesProvider` en `src/state/` que envuelven los repositorios; la UI no toca IndexedDB directamente.
- Estilos adicionales mínimos y aditivos en `src/styles/` solo para estados no cubiertos por `styles.css` (p. ej. toasts si el template no los trae completos), sin alterar clases existentes.
- Imágenes de productos en `public/images/bonsai/` (galería de 2–3 imágenes por producto del seed).
- Sin dependencias de runtime nuevas.
