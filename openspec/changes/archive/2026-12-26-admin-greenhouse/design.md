# Design

## Context

Ver `proposal.md` para el motivo y `specs/*/spec.md` para los requisitos. El punto de partida es una SPA React 19 + Vite + TypeScript con IndexedDB nativo (`DB_VERSION = 1`, 11 stores) y un admin mínimo en `/admin` con productos, pedidos y respaldo. Los datos del catálogo y las guías viven en IndexedDB; `/guias` y `/guias/:slug` siguen siendo placeholders; la cuenta premium de `/cuenta` ya está implementada y debe conservar su diseño.

Restricciones que condicionan el diseño:

- Sin backend, sin librerías de estado/UI/IndexedDB y sin dependencias nuevas de runtime.
- Estilos aditivos con prefijo propio, sin redefinir clases del template Homzen; el panel admin debe tener la misma calidad visual que `/cuenta` pero con identidad operativa propia.
- Los respaldos JSON son el único mecanismo de portabilidad entre navegadores; los datos existentes no pueden perderse al actualizar.

## Goals / Non-Goals

**Goals**

- Convertir `/admin` en **El invernadero** con hero, KPIs reales, acciones rápidas y secciones de trabajo navegables por URL.
- Incorporar ciclo editorial completo a productos y guías, CRUD de categorías, edición de contenido de Home, cupones y biblioteca de imágenes local.
- Mantener integridad de tienda: lo no publicado no se compra, no se lista ni se cuenta; los pedidos conservan snapshots.
- Migrar IndexedDB a v2 de forma atómica y compatible con respaldos v1.
- Mantener accesibilidad, responsive y rendimiento del demo local.

**Non-Goals**

- Backend, autenticación real, CMS multiusuario, sincronización en tiempo real entre pestañas/dispositivos o pagos reales.
- Subida real de archivos, almacenamiento de binarios/base64 en IndexedDB o CDN.
- Rediseñar clases o componentes visuales públicos del template Homzen.
- Gestionar usuarios, reseñas, leads o una papelera de productos desde el invernadero (solo se conservan los existentes y se documenta su estado local).

## Decisions

### D1. Experiencia de administración y enrutado

- `/admin` se convierte en **El invernadero**, protegido por `requireAdmin`. El rol se comprueba antes de montar el panel, por lo que un cliente ve “Acceso denegado” sin que se carguen datos administrativos.
- El panel se organiza en secciones `resumen`, `productos`, `categorias`, `guias`, `contenido`, `cupones`, `pedidos` y `datos`, persistidas en el query param `seccion` (`/admin?seccion=...`). Una sección desconocida cae en `resumen`; la navegación usa enlaces/botones con `aria-current="page"` y conserva foco visible.
- Las acciones rápidas del hero abren la sección destino y el editor correspondiente mediante un query param transitorio `accion` (`nuevo-producto`, `nueva-guia`, `nueva-categoria`), que se retira al cerrar el editor con `replace`. Así “Nueva guía” navega a Guías y abre un borrador.
- El hero muestra saludo al admin, KPIs derivados de datos reales (no hardcodeados) y un aviso persistente de administración local (IndexedDB + respaldo JSON). Los KPIs se calculan con los datos administrativos: pedidos `pendiente`/`confirmado`, suma de `totalCents` de pedidos no cancelados, publicados/total de productos, publicados con `stock <= 2`, publicados/total de guías y cupones activos/total.
- Tras login/registro: si existe `next` interno saneado se respeta; si no, admin aterriza en `/admin` y cliente en `/cuenta`. El header muestra “Invernadero” solo al admin. `/cuenta` conserva su diseño y añade un CTA visible “Entrar al invernadero” solo para admins.

### D2. Modelo de datos y persistencia v2

- `src/types.ts`: se añade `ProductStatus = 'borrador' | 'publicado' | 'archivado'` y `ArticleStatus = 'borrador' | 'publicado'`.
  - `Product`: campos nuevos obligatorios `status: ProductStatus` y `updatedAt: string` (se conserva `createdAt`).
  - `Article`: `status: ArticleStatus`, `createdAt: string`, `updatedAt: string`, `publishedAt: string | null`. `readTime` sigue siendo opcional en el tipo para borradores, pero obligatorio al publicar.
  - `Category`, `HomeContent`, `CouponRecord` no cambian de forma; sus validaciones se centralizan en helpers de dominio.
- `DB_VERSION = 2`. `openDb()` pasa `request.transaction` y `oldVersion` a `upgrade()`. En `onupgradeneeded` se aseguran todos los stores e índices existentes, se crean los índices `status` de `products` y `articles` y, si `oldVersion < 2`, se migran los registros existentes dentro de la misma transacción `versionchange`.
- La migración de datos se hace con cursores/`getAll` + `put` **encolando peticiones de forma síncrona dentro de callbacks**, no con `await` entre peticiones, para que la transacción no se cierre antes de terminar. Cualquier error aborta la transacción completa y falla la apertura sin dejar la base a medias.
- Helpers de normalización compartidos (`migrateProductRecord`, `migrateArticleRecord`) asignan valores por defecto solo si faltan: producto → `status: 'publicado'`, `updatedAt` desde `createdAt` o fecha actual; artículo → `status: 'publicado'`, `createdAt` derivado de `publishedAt` (o fecha actual), `updatedAt` desde `createdAt`, `publishedAt` conservado. No sobrescriben valores v2 existentes.
- Seed: `src/seed/index.ts` normaliza los JSON actuales a v2 al exportar (`seedProducts`, `seedArticles`) en lugar de duplicar fechas en 33 registros JSON. `resetSeed` escribe esos datos normalizados y conserva usuarios, pedidos, `orderCounter`, leads y sesión. **No se incrementa `SEED_VERSION`**: así `seedIfNeeded` no sobrescribe ediciones locales de un usuario v1 al actualizar; las instalaciones nuevas y el reset reciben los datos v2 normalizados y la migración rellena las bases existentes.

### D3. Separación de lecturas públicas y administrativas

- `productsRepository` y `articlesRepository` exponen consultas públicas explícitas (`listPublic`, `queryPublic`, `getPublishedBySlug`, `listPublishedRelated`, `getPublishedByIds`, `articlesRepository.listPublished`, `listRelatedPublished`, `getPublishedBySlug`) que filtran `status === 'publicado'`. Las consultas administrativas (`listAll`, `getById`) quedan separadas y no las consume `StoreContext` público.
- `StoreContext` carga solo productos y guías publicados, categorías, reseñas, contenido y settings. Se añade `refresh()` que vuelve a ejecutar esas consultas sobre la misma conexión (sin cerrar/reabrir IndexedDB). `retry()` se mantiene para errores de apertura.
- El admin no reutiliza los productos públicos de `StoreContext`: un hook de datos administrativos (`useGreenhouseData`) carga todos los productos, todas las guías, categorías, pedidos, cupones y contenido, con estados de carga/error/reintento. Tras cada mutación: se recarga el hook, se llama a `store.refresh()` y, cuando corresponde (borrado, importación, reset, pedidos que cambian stock), a `cart.refresh()` y `favorites.refresh()`. Las superficies públicas se actualizan sin recargar.
- `CartContext`: cada `CartItem` incorpora `available` y `unavailableCount`. Si el producto no está en la lista pública (inexistente, borrador o archivado), el ítem queda `available: false`, con precio/subtotal 0 y controles de cantidad deshabilitados; el subtotal general excluye no disponibles. El header mantiene el total de unidades del carrito; `/carrito` y `/checkout` usan `unavailableCount` para bloquear la confirmación y mostrar el aviso. `cartRepository.add`/`setQty` (salvo `qty = 0` para poder eliminar) leen el producto y exigen `status === 'publicado'` y stock suficiente, lanzando un error de dominio en español si no.
- `FavoritesContext`: conserva los registros crudos del propietario, pero `favoriteIds`, `count` y la lista visible se derivan de los productos publicados de `StoreContext`. `favoritesRepository.toggle` incluye el store `products` en su transacción: eliminar un favorito siempre se permite; crear uno nuevo exige producto publicado. Al republicarse un producto, el favorito existente reaparece automáticamente.
- `ordersRepository.createOrder`: la transacción incluye `products`, `orders`, `cartItems`, `meta` y `coupons`. Dentro de la transacción se relee cada producto (debe existir y estar `publicado`, además de stock suficiente) y el cupón normalizado (debe existir y estar activo). Cualquier fallo aborta todo: sin pedido, sin descuento de stock y sin borrar carrito. Los snapshots de pedidos no se recalculan nunca.
- Componentes públicos que consumen guías (`NewsSection`, `AccountPage`, etc.) usan la lista publicada ordenada por `featured` descendente y `publishedAt` descendente; para `publishedAt` nullable se usa un helper de fecha segura. Favoritos visibles de `/cuenta` y tarjetas de cuidado se filtran por productos publicados.

### D4. Ciclo editorial, duplicado y categorías

- Las transiciones de producto permiten cualquier cambio entre estados distintos de `{borrador, publicado, archivado}`. La UI muestra dos acciones de estado por fila/editor según el estado actual, además de Vista previa, Duplicar, Ver en tienda (solo `publicado`) y Eliminar. `transitionProductStatus` valida el estado destino y actualiza `status` + `updatedAt` en una transacción.
- “Guardar” en un producto nuevo crea en `borrador`. Editar un producto conserva su estado; publicar exige que el formulario sea válido. Validaciones de producto centralizadas (campos existentes + `status`, `updatedAt`), incluyendo `isAllowedImageRef` para cada imagen.
- Duplicar lee el producto original en una transacción sobre `products`, genera nuevo `id`, nombre `${name} (copia)`, fechas nuevas, estado `borrador`, copia el resto de campos y obtiene el primer slug libre entre `${slug}-copia`, `${slug}-copia-2`, etc. comprobando el índice único `slug`. Abre el editor de la copia.
- Stock rápido: control numérico por fila; al confirmar llama a una mutación que valida entero ≥ 0, actualiza `stock` y `updatedAt` y revierte el valor local con toast de error si falla.
- Eliminar producto mantiene la confirmación explícita, limpia `cartItems` y `favorites` y no toca `orders`. Archivar sigue siendo la alternativa destacada. Las categorías referenciadas por cualquier producto no pueden eliminarse: la transacción consulta el índice `categoryId` de `products` y rechaza con el conteo; reordenar actualiza los valores `order` en una transacción y los guarda normalizados.
- Categorías: validación de nombre, slug único, descripción, imagen con referencia permitida y `order` entero ≥ 0; guardado con validación de slug contra el índice único y refresco de la tienda.

### D5. Guías, editor de bloques y páginas públicas

- Se sustituyen las rutas placeholder por `GuidesPage` y `GuideDetailPage`. `/guias` lista solo publicadas con metadatos, marca de destacada y estado vacío; `/guias/:slug` busca solo publicadas, muestra `ArticleBody`, hasta 3 relacionadas publicadas de la misma categoría y “Guía no encontrada” con enlace a `/guias` para borradores o slugs inexistentes.
- `ArticleBody` renderiza `paragraph` → `<p>`, `heading` → encabezado semántico y `list` → `<ul><li>` como texto React (sin `dangerouslySetInnerHTML`). Se reutiliza en el detalle público y en la vista previa del admin.
- Editor de guías: lista administrativa con estado y acciones; formulario modal con campos de metadatos y un editor de bloques con ids locales estables, tipo, texto/ítems, añadir/quitar y mover arriba/abajo bloques e ítems. Al guardar se convierten a `ArticleBlock[]` en orden.
- Reglas: borrador exige título y slug válido único; publicar (o guardar una publicada) exige además extracto, imagen, categoría, autor, tiempo de lectura y todos los bloques no vacíos. `saveArticle`/`setArticleStatus` persisten `updatedAt`; la primera publicación asigna `publishedAt` ISO si es `null`, las siguientes transiciones lo conservan; pasar a borrador no borra contenido. Vista previa con estado local sin guardar y aviso de “Vista previa”.
- Home y `/cuenta` ya consumen `articles` de `StoreContext`; al pasar a publicado/borrador y refrescar el store se actualizan sin código de admins extra.

### D6. Contenido de Home y contacto

- La sección Contenido trabaja sobre una copia editable de `meta.content` dividida en subsecciones `hero`, `services`, `counters`, `benefits`, `team`, `partners`, `contact`. Cada subsección tiene su propio borrador, indicador `dirty`, “Guardar sección” y “Descartar cambios”; cambiar de subsección con cambios pendientes abre confirmación modal.
- Validadores puros por sección (`validateHomeSection`): al menos un ítem en cada colección; textos obligatorios; `value` de contadores entero ≥ 0; iconos de `services`/`benefits` contra una lista blanca exportada con los iconos conocidos del template; imagen y `alt` obligatorios en hero/team; contacto con descripción, dirección, teléfono y email válido. Los ítems nuevos reciben id único (`crypto.randomUUID` con fallback).
- `saveHomeSection(db, key, value)` usa una transacción `meta` readwrite: lee `content`, valida la sección, reemplaza solo esa clave y guarda el objeto completo; evita pisar cambios de otras secciones. Luego `store.refresh()` actualiza Home, Footer y `/cuenta`.
- Vista previa: se reutilizan los componentes reales de sección de Home con el borrador local, contenidos en un marco con estilos del template. La vista previa no persiste ni modifica la Home pública hasta guardar.
- `/cuenta` y Footer ya leen `content.contact`; se amplía la tarjeta de asesoría de `/cuenta` para mostrar también la descripción y dirección del contacto persistido, manteniendo los enlaces `mailto:`/`tel:` actualizados.

### D7. Biblioteca de imágenes y subida simulada

- `src/lib/mediaLibrary.ts` mantiene un manifiesto estático tipado de las imágenes de `public/images/bonsai` (grupo “Bonsáis” para la raíz y “Equipo” para `team/`), generado a partir del inventario de assets. Evita listar directorios o hacer peticiones extra en runtime; si se agregan imágenes al proyecto se actualiza el manifiesto (documentado en README).
- `MediaPicker` es un modal reutilizable con grupos, búsqueda insensible a mayúsculas por nombre/ruta, miniaturas con `loading="lazy"`, estado vacío, selección simple o múltiple (galería de producto) y vista previa. Se usa en producto, categoría, guía, hero y equipo.
- Los modales de edición también usan `Modal`; para permitir `MediaPicker` dentro de un editor se mejora `Modal` con una pila simple de diálogos abiertos: solo el diálogo superior atrapa Tab y maneja Escape, y cada uno devuelve el foco a su disparador. Así no hay trampas de foco anidadas.
- URL manual y valores persistidos: helper `isAllowedImageRef` acepta rutas que empiezan por `/images/bonsai/` o URLs `http(s)://` válidas y rechaza `data:`, `blob:`, `javascript:` y cadenas vacías/mal formadas. La misma validación se aplica en formularios y en respaldos.
- Subida simulada: `<input type="file" accept="image/jpeg,image/png,image/webp,image/gif">`; valida MIME y tamaño ≤ 5 MB; si es válido crea una vista previa temporal con `URL.createObjectURL` (sin `FileReader`, sin base64) etiquetada “Subida simulada: el archivo no se guarda”. Al cambiar de archivo, cerrar el selector o desmontar se revoca el objeto URL. La vista previa temporal no se asigna al valor del formulario ni se persiste; para guardar se debe elegir una imagen de biblioteca o URL.

### D8. Cupones

- `couponsRepository` añade operaciones administrativas (`listAll`, `create`, `updateValue`, `setActive`, `remove`) o se agrupan en `adminRepository`, manteniendo `getActive`/`listActive` para checkout. El código se normaliza con `normalizeCouponCode` (trim + mayúsculas), se valida con `^[A-Z0-9][A-Z0-9_-]{2,23}$`, es clave primaria y queda inmutable tras crear; `value` entero 1–100; `type` siempre `percent`.
- La UI de Cupones lista código, porcentaje, estado y acciones; crear/editar valor, activar/desactivar y eliminar con confirmación. Cada cambio refresca KPIs y store.
- Checkout: al aplicar se sigue usando `getActive`; al confirmar, `createOrder` revalida el cupón dentro de la transacción (`coupons` incluido) y calcula el descuento con el valor vigente. Si el cupón desapareció o se desactivó, lanza `CouponError`, no crea pedido y conserva carrito. Los pedidos guardan código y descuento como snapshot.

### D9. Respaldo, importación y reset

- `BACKUP_SCHEMA_VERSION = 2` (alineado con `DB_VERSION`). `exportBackup` mantiene los 11 stores y excluye `meta.session`; los campos nuevos viajan en productos y artículos.
- `validateBackup` acepta `schemaVersion` 1 o 2:
  - v1 se normaliza en memoria con los mismos helpers de migración y luego se valida como v2.
  - v2 exige campos editoriales y fechas válidos, estados permitidos, slugs únicos, ids únicos, referencias `categoryId` existentes, imágenes con `isAllowedImageRef`, cupones con código normalizado/valor 1–100/`active` booleano, bloques de artículo válidos y, si existe, estructura válida de `meta.content`.
  - Cualquier versión distinta o registro inválido lanza `AdminError` en español antes de abrir la transacción de escritura.
- `importBackup` escribe todos los stores en una única transacción, conserva `meta.session` existente y devuelve el backup normalizado v2. Tras importar, el panel recarga datos, refresca store/carrito/favoritos y, si el usuario de la sesión ya no existe, se cierra la sesión (comportamiento actual). Los errores de escritura revierten la transacción.
- `resetSeed` escribe seed v2 normalizado, conserva usuarios/pedidos/`orderCounter`/leads/sesión y sanea carrito/favoritos huérfanos. El panel Datos mantiene ExportImportPanel y el reset con confirmación, actualizando la documentación visible a esquema v2.

### D10. Estilos, accesibilidad y rendimiento

- Nuevo `src/styles/greenhouse.css` importado en `main.tsx`, exclusivamente con clases prefijadas `.bonsai-greenhouse-*` y variables locales; no se redefinen clases del template. Usa la paleta, tipografías y botones existentes (`.tf-btn`, iconos `icon-*`) para una estética premium coherente con `/cuenta`.
- Layout responsive con grid/flex y contenedores con `overflow-x: auto` para tablas; sin desbordamiento horizontal en 360/768/1440. KPIs en grid adaptable; hero y navegación colapsan en móvil; foco visible; estados `role="status"`/`role="alert"`; animaciones decorativas desactivadas con `@media (prefers-reduced-motion: reduce)`.
- Componentes admin separados en `src/components/admin/` (hero/KPIs, secciones, formularios y editores) y un hook de datos para mantener `AdminPage` como orquestador. Se reutilizan `Modal`, `ExportImportPanel`, `OrderStatusSelect` y helpers de formato.
- Sin nuevas dependencias; sin base64/binarios en IndexedDB; miniaturas lazy; cálculos de KPIs memoizados. La sincronización entre pestañas no es automática: los cambios en otra pestaña se ven al recargar/navegar y el checkout revalida atómicamente antes de confirmar.

## Risks / Trade-offs

- **Rollback de esquema:** una build anterior con `DB_VERSION = 1` no puede abrir una base ya migrada a v2 (`VersionError`). Mitigación: para volver atrás, mantener una build que conserve `DB_VERSION = 2` o indicar limpiar datos del sitio/importar un respaldo; documentarlo en README. Los respaldos v1 siguen siendo importables en v2.
- **Migración durante `onupgradeneeded`:** usar `await` dentro del callback puede cerrar la transacción antes de tiempo. Mitigación: cursores/`getAll` con peticiones encoladas sincrónicamente en callbacks y prueba de actualización desde una base v1 real.
- **Datos locales por pestaña:** dos pestañas pueden quedar desincronizadas (admin y tienda). Mitigación: `refresh()` tras mutaciones en la pestaña activa y revalidación atómica de producto/cupón/stock al crear pedido; se documenta que no hay sincronización multiusuario.
- **Seed y ediciones locales:** incrementar `SEED_VERSION` habría reseteado ediciones del admin al migrar. Mitigación: no incrementarlo y confiar en la migración; instalaciones nuevas y reset usan el seed normalizado.
- **Subida simulada:** los usuarios no pueden añadir archivos nuevos al sitio, solo elegir biblioteca o URL. Mitigación: mensaje claro en la zona de carga y documentación; se evita romper el rendimiento y los respaldos.
- **Manifiesto de imágenes:** si se agregan assets a `public/images/bonsai` sin actualizar el manifiesto, no aparecerán en el selector. Mitigación: dejarlo indicado en README y cubrir la actualización en tareas.
- **Estilos y foco en modales anidados:** el selector dentro de editores modales puede romper focus trap si se ignoran capas. Mitigación: pila de modales en `Modal` y verificación con teclado/Escape; estilos aislados con prefijo.

## Migration Plan

1. Antes de desplegar, el usuario puede exportar un respaldo v1 desde `/admin` (Datos); la app nueva lo aceptará igualmente.
2. Se despliega la build con `DB_VERSION = 2`: al abrir, IndexedDB ejecuta `onupgradeneeded`, crea los índices `status` y migra productos/artículos existentes en una transacción atómica. Los demás stores quedan intactos.
3. `seedIfNeeded` no sobrescribe ediciones (mismo `SEED_VERSION`); las instalaciones nuevas y `resetSeed` usan los registros v2 normalizados.
4. Las exportaciones pasan a `schemaVersion: 2`; las importaciones aceptan v1 y v2, normalizan a v2 y conservan la sesión. Cualquier fallo de validación o escritura no altera la base.
5. Rollback: volver a una build con `DB_VERSION = 1` sobre una base v2 no es posible sin limpiar el almacenamiento del origen. Si se necesita revertir, desplegar una build correctiva que mantenga `DB_VERSION = 2` y deshabilite las funciones nuevas, o documentar al usuario exportar/limpiar/importar.
