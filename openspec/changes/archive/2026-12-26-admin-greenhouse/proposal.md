# Proposal

## Why

El comprador ya tiene un espacio premium en `/cuenta`, pero el administrador solo cuenta con un panel mínimo para productos, pedidos y respaldo: no puede gestionar categorías, guías, contenido de la Home ni cupones, y todo lo que publica queda visible al instante sin ciclo editorial. Además, `/guias` y `/guias/:slug` siguen siendo placeholders y el contenido de la Home solo puede cambiarse editando el seed.

Se necesita convertir `/admin` en **El invernadero**, el espacio de trabajo del administrador para cultivar, curar y publicar todo lo que el comprador ve después, manteniendo la naturaleza 100 % local del demo (IndexedDB, sin backend ni CMS multiusuario).

## What Changes

- **El invernadero (`/admin`)**: hero propio con saludo al admin, seis KPIs reales (pedidos por atender, ingresos no cancelados, productos publicados, stock bajo, guías publicadas y cupones activos), acciones rápidas y secciones de trabajo (`Resumen`, `Productos`, `Categorías`, `Guías`, `Contenido`, `Cupones`, `Pedidos`, `Datos`). El admin aterriza en `/admin` al iniciar sesión sin `next`; `/cuenta` sigue existiendo como su cuenta personal con un CTA destacado al invernadero.
- **Productos con ciclo editorial**: estados `borrador → publicado → archivado` con todas las transiciones, `updatedAt`, búsqueda/filtros, stock editable en línea, duplicado con slug único, vista previa interna y “Ver en tienda” para publicados. El storefront, la Home, la búsqueda y `/cuenta` consumen solo productos publicados; los pedidos históricos conservan su snapshot.
- **Categorías administrables**: CRUD completo con nombre, slug único, descripción, imagen y orden; reordenamiento; bloqueo de eliminación si tiene productos asignados para evitar huérfanos.
- **Guías publicables**: CRUD de guías con editor de bloques (`paragraph`, `heading`, `list`), extracto, imagen, categoría, autor, tiempo de lectura, destacada, vista previa y estados editoriales. Publicar reemplaza los placeholders de `/guias` y `/guias/:slug` con listado, detalle, relacionados y vista de no encontrada; Home y `/cuenta` muestran solo guías publicadas.
- **Contenido completo de la Home**: editor por secciones (`hero`, `services`, `counters`, `benefits`, `team`, `partners`, `contact`) con agregar/quitar/reordenar ítems, selector de iconos conocidos, biblioteca de imágenes, vista previa con los componentes reales, guardado por sección y descarte de cambios. El contacto actualizado alimenta Footer y la tarjeta de asesoría de `/cuenta`.
- **Cupones**: CRUD con código normalizado único, descuento porcentual válido y activación/desactivación inmediata; el checkout solo acepta cupones activos y revalida el cupón al crear el pedido.
- **Biblioteca local de imágenes**: selector reutilizable de imágenes locales agrupadas y buscables, con URL manual opcional y **subida simulada** de archivo (validación y vista previa local sin persistir binarios/base64) para no afectar el rendimiento ni inflar los respaldos.
- **Persistencia y respaldo v2**: subir `bonsai-store` a versión 2 con migración no destructiva de productos y artículos existentes (`status`, `updatedAt`, `createdAt`/`publishedAt`), actualizar seed y export/import JSON; aceptar respaldos v1 migrándolos a v2 y rechazar versiones desconocidas.
- **Integridad de tienda**: un producto pasado a borrador/archivado deja de ser comprable, el carrito lo marca “No disponible” y bloquea el checkout hasta quitarlo; el pedido atómico rechaza productos no publicados; los favoritos de productos no publicados se conservan pero no se listan ni cuentan en la tienda pública.

## Capabilities

### New Capabilities

- `greenhouse-panel`: experiencia de administración en `/admin` (acceso, aterrizaje del login admin, hero, KPIs de salud de la tienda, acciones rápidas, navegación por secciones, aviso de demo local y relación con `/cuenta`).
- `catalog-management`: ciclo editorial y administración de productos y categorías, incluyendo visibilidad pública, duplicado, stock rápido, preview y protección de categorías.
- `guide-publishing`: gestión editorial de guías, editor de bloques, vista previa y publicación pública en `/guias` y `/guias/:slug`.
- `home-content-management`: edición por secciones del contenido de la Home y contacto, vista previa, validación y propagación a Home/Footer/cuenta.
- `coupon-management`: administración de cupones y validación de vigencia en checkout y creación de pedidos.
- `local-media-library`: biblioteca local de imágenes reutilizable, URL manual y subida simulada sin persistencia binaria.
- `editorial-persistence`: esquema IndexedDB v2, migración no destructiva, sincronización de seed y respaldo JSON v2 compatible con v1.

### Modified Capabilities

- `catalog-browsing`: el catálogo público y la búsqueda excluyen productos en borrador o archivados.
- `product-detail`: la ficha pública solo resuelve productos publicados; borrador, archivado o inexistente muestra “Bonsái no encontrado”.
- `shopping-cart`: ítems que apuntan a productos no publicados se marcan “No disponible”, no suman al subtotal y bloquean el checkout hasta quitarlos.
- `favorites`: los favoritos de productos no publicados se conservan en IndexedDB pero no se listan ni cuentan en la UI pública.

## Impact

- `src/types.ts`: `EditorialStatus`, campos editoriales en `Product` y `Article`, `Article.publishedAt` nullable.
- `src/db/database.ts`: `DB_VERSION = 2`, migración en `onupgradeneeded` e índices `status`.
- `src/db/repositories.ts`, `src/db/adminRepository.ts`, `src/db/seed.ts`, `src/db/ordersRepository.ts`, `src/db/couponsRepository.ts`: consultas públicas vs. admin, mutaciones editoriales transaccionales, contenido, cupones, categorías, guías y creación de pedidos con revalidación.
- Seed (`src/seed/products.json`, `articles.json`, `content.json`, versión) y `src/db/seed.ts`: datos v2 y sincronización.
- `src/pages/AdminPage.tsx` y `src/pages/AccountPage.tsx`: nuevo panel y CTA de administrador.
- Nuevas páginas/componentes: `GuidesPage`, `GuideDetailPage`, `ArticleBody`, `MediaPicker`, editores de producto/categoría/guía/contenido/cupón, KPIs del invernadero.
- `src/styles/greenhouse.css` (nuevo, aditivo y con prefijo `.bonsai-greenhouse-*`) y ajustes mínimos en `src/styles/auth-admin.css` solo para el CTA admin de cuenta si hace falta; sin redefinir clases del template.
- `Header`, `LoginPage`, `StoreContext`, `CartContext`, `FavoritesContext`, `CheckoutPage`, `CartPage`, `HomePage` y componentes de secciones de Home para reflejar publicación y refresco.
- `README.md`: documentación del invernadero, estados editoriales, biblioteca de imágenes, esquema v2 y alcance local.
- Sin dependencias de runtime nuevas ni backend.
