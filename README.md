# Bonsái & Raíz — demo de tienda de bonsáis

Tienda demostrativa de bonsáis construida sobre el tema visual **Homzen** (copia fiel de estilos y markup), con datos 100 % locales en IndexedDB y sin backend. Este repositorio implementa la **Fase 0 (fundaciones)** del plan `docs/plan-bonsai-demo.md`; las fases 1–5 se agregan con los cambios OpenSpec de `openspec/changes/`.

**Estado actual:** Fases 0–3 implementadas (fundaciones, home, catálogo/detalle/carrito y `checkout-account-admin`: cuenta demo, checkout simulado, pedidos y panel admin local) y en curso `admin-greenhouse` (El invernadero, esquema editorial v2 y contenido administrable). Las tareas 6.4 y 6.5 (deploy en Vercel) quedan postergadas al cierre de la Fase 5.

## Requisitos

- Node.js 20 o superior (probado con Node 24)
- npm 10 o superior
- Navegador moderno con IndexedDB (el demo no funciona sin almacenamiento local disponible)

## Comandos

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm run typecheck  # TypeScript sin emitir
npm run build      # tsc --noEmit + vite build -> dist/
npm run preview    # sirve el build de dist/ (http://localhost:4173)
```

## Stack

- React 19 + React Router (SPA, `BrowserRouter`)
- Vite + TypeScript
- IndexedDB nativa (`bonsai-store`, versión 2) sin wrappers
- Tema Homzen servido como assets estáticos desde `public/theme/` (`css/`, `fonts/`, `images/`), en el mismo orden de hojas que el template original
- Cero jQuery, Bootstrap JS, WOW.js, nice-select o librerías de UI/estado

## Estructura

```
bonsai-demo/
├── index.html              # enlaza las hojas del tema y el módulo src/main.tsx
├── public/
│   ├── theme/              # copia fiel del tema Homzen (css, fonts, images)
│   └── images/bonsai/      # 30 ilustraciones del seed (6 por categoría)
├── scripts/
│   └── generate_bonsai_images.py  # generador determinista de las 30 imágenes (Python + Pillow)
├── src/
│   ├── components/         # Header, Footer, BonsaiCard, StorefrontLayout
│   ├── pages/              # HomePage, NotFoundPage
│   ├── db/                 # database.ts (openDb, helpers), seed.ts, repositories.ts
│   ├── seed/               # JSON versionado + SEED_VERSION
│   ├── state/              # StoreProvider / useStore
│   ├── styles/app.css      # estilos mínimos aditivos
│   ├── lib/format.ts       # formato de moneda USD
│   ├── types.ts            # tipos de dominio
│   ├── App.tsx             # rutas / y *
│   └── main.tsx
├── docs/                   # plan, reporte de Fase 0
├── openspec/               # specs y cambios (SDD)
└── vercel.json             # rewrite SPA + caché de assets
```

## Datos locales y seed

- Base IndexedDB: `bonsai-store` v2 con 11 object stores: `products`, `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles`, `coupons`, `leads`, `meta`.
- Al primer arranque, `seedIfNeeded` escribe en una única transacción `readwrite` las **5 categorías**, los **30 productos** (6 por categoría, 12 destacados, precios en centavos), las **3 guías** publicadas, el cupón `BONSAI10`, el contenido de Home, `meta.settings`, `meta.orderCounter = 0` y `meta.seedVersion = '2026-12-25.2'`.
- El seed es idempotente: recargar no duplica registros. Si se cambia `SEED_VERSION` en `src/seed/index.ts`, se re-sincronizan los registros del seed sin borrar datos de usuario con otros `id`.
- Todos los importes se guardan en **centavos** (`priceCents`) y se formatean con `Intl.NumberFormat('es', { style: 'currency', currency: 'USD' })`.

### Imágenes del seed

Las 30 imágenes de `public/images/bonsai/<slug>.jpg` (1200×800 JPEG) se generan con `scripts/generate_bonsai_images.py`. El script es determinista (seed por producto) y acepta `--only` y `--out`:

```bash
python3 scripts/generate_bonsai_images.py            # regenera las 30
python3 scripts/generate_bonsai_images.py --only ficus-retusa
```

Requiere Python 3 y Pillow. Los paths se pueden reemplazar por fotos reales manteniendo los mismos nombres y proporción 3:2.

### Resetear IndexedDB

En DevTools → Consola:

```js
indexedDB.deleteDatabase('bonsai-store');
location.reload();
```

O en Firefox: Almacenamiento → IndexedDB → `bonsai-store` → eliminar y recargar.

### Simular IndexedDB no disponible

```js
Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true });
```

Al recargar (o ejecutar en consola tras borrar la propiedad) la app muestra el aviso en español con botón “Reintentar”.

## Persistencia v2, migración y respaldos

- **Esquema v2:** la base IndexedDB `bonsai-store` se abre en la **versión 2** y conserva los 11 stores (`products`, `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles`, `coupons`, `leads`, `meta`). Se añadieron índices `status` en `products` y `articles`.
- **Campos editoriales:** cada producto incluye `status` (`borrador` | `publicado` | `archivado`) y `updatedAt`; cada guía incluye `status` (`borrador` | `publicado`), `createdAt`, `updatedAt` y `publishedAt` (fecha ISO o `null`). Los datos semilla se normalizan a v2 en memoria sin cambiar `SEED_VERSION` (`2026-12-25.2`), de modo que actualizar la app no pisa ediciones locales ya guardadas.
- **Migración automática desde v1:** al abrir una base v1, `onupgradeneeded` crea los índices `status` y migra productos y artículos dentro de la misma transacción `versionchange`: productos existentes pasan a `status: 'publicado'` con `updatedAt` derivado de `createdAt` (o la fecha actual si faltara); guías existentes pasan a `status: 'publicado'` con `createdAt` derivado de `publishedAt`, `updatedAt` y `publishedAt` conservado. La migración encola cursores/escrituras de forma síncrona y cualquier error aborta toda la actualización: no deja la base a medias ni modifica el resto de stores (usuarios, pedidos, carrito, favoritos, reseñas, cupones, leads y `meta` se conservan intactos).
- **Exportación v2:** «Exportar JSON» en `/admin` → Datos genera `{ app: 'bonsai-demo', schemaVersion: 2, exportedAt, stores }` con los 11 stores, incluye los campos editoriales y **excluye siempre `meta.session`**. Las imágenes viajan solo como rutas `/images/bonsai/...` o URLs `http(s)`; no se guardan binarios, base64 (`data:`) ni URLs `blob:` en IndexedDB ni en el respaldo (la exportación rechaza el archivo si detecta un valor binario prohibido).
- **Validación e importación:** «Importar JSON» acepta respaldos `schemaVersion: 1` y `2`. Los v1 se normalizan en memoria a v2 con los mismos valores por defecto que la migración. Los v2 se validan estrictamente antes de escribir: `app`, versión soportada, los 11 stores como arreglos, claves primarias presentes y únicas, slugs únicos, categorías referenciadas existentes, estados editoriales y fechas válidos, cupones porcentuales con entero 1–100 y `active` booleano, bloques de guía válidos, imágenes permitidas y estructura de `meta.content`. Cualquier versión desconocida (por ejemplo `schemaVersion: 3`) o registro inválido falla con un mensaje en español sin abrir la transacción de escritura.
- **Importación atómica:** la importación reemplaza los 11 stores en una única transacción `readwrite`, conserva la sesión activa (`meta.session`) y devuelve el respaldo normalizado a v2. Ante un fallo de validación o de escritura se revierte por completo: datos y sesión quedan como estaban. Si el usuario de la sesión ya no existe tras importar, la app cierra sesión.
- **Restablecer seed:** escribe el seed v2 normalizado (productos, categorías, artículos, reseñas, cupón, settings y contenido) y conserva usuarios, pedidos, `orderCounter`, leads y sesión, limpiando referencias huérfanas de carrito y favoritos.
- **Rollback:** una build anterior con `DB_VERSION = 1` **no puede abrir** una base ya migrada a v2 (`VersionError`). Para volver atrás sin perder datos hay que mantener una build con `DB_VERSION = 2` y deshabilitar las funciones nuevas, o exportar un respaldo, limpiar los datos del sitio e importar en una base v1. Los respaldos v1 exportados antes del cambio siguen siendo importables en v2.

## Superficies públicas, carrito, favoritos y pedidos

- **Solo publicado en superficies públicas:** Home, `/catalogo`, la ficha `/producto/:slug`, las búsquedas, los productos relacionados y los listados de guías consultan únicamente registros con `status: 'publicado'`. Los borradores y productos archivados no aparecen en listados, búsquedas, fichas públicas ni en Home/`/cuenta`; las guías publicadas se ordenan primero por destacadas y luego por `publishedAt` descendente, y las que no tienen fecha usan `createdAt` como respaldo.
- **Refresco sin recargar:** `StoreContext` carga en cada arranque solo productos y guías publicados y expone `refresh()`, que repite esas consultas sobre la misma conexión de IndexedDB. Al publicar, archivar o despublicar desde El invernadero se refresca el catálogo público sin recargar la página.
- **Carrito con productos no disponibles:** el carrito conserva el registro aunque su producto se borre, archive o pase a borrador, pero lo muestra como **«No disponible»**, con los controles deshabilitados y fuera del subtotal. `cartRepository` rechaza agregar o incrementar cantidades de productos no publicados (en español) y permite eliminar la línea con `qty = 0`; `/carrito` bloquea el checkout mientras haya ítems no disponibles y `/checkout` avisa y deshabilita la confirmación hasta quitarlos. Al quitar el ítem no disponible, el subtotal y el total se recalculan.
- **Favoritos sin publicar:** los favoritos guardados de un producto que deja de estar publicado permanecen intactos en IndexedDB, pero se ocultan del listado de `/cuenta`, del contador y de los corazones públicos. `favoritesRepository.toggle` rechaza agregar productos no publicados y permite quitarlos; si el producto se republica, el favorito reaparece automáticamente sin volver a pulsar el corazón.
- **Pedidos con revalidación atómica y snapshots:** al confirmar un pedido, `createOrder` revalida dentro de una única transacción `readwrite` (stores `products`, `orders`, `cartItems`, `meta` y `coupons`) que cada producto existe, está `publicado` y tiene stock suficiente, y que el cupón existe, está activo y es porcentual con valor entero 1–100. Si falla el producto (`OrderUnavailableError`) o el cupón (`CouponError`), se aborta todo con un mensaje en español: no se crea el pedido, no se descuenta stock, no avanza el contador y el carrito queda intacto. Un pedido confirmado guarda un **snapshot inmutable** de nombre, slug, imagen y precio de cada producto, además del cupón aplicado: modificar, archivar o eliminar después el producto o el cupón no altera el pedido histórico. Los cupones se normalizan con `trim` + mayúsculas al consultarlos y aplicarlos.

## Cuenta demo, checkout y admin (Fase 3)

- **Entrar / registrarse:** `/entrar` (tabs «Iniciar sesión» / «Registro»). El login es **local y demostrativo**: verifica la contraseña con PBKDF2-SHA-256 (Web Crypto) contra el hash guardado en IndexedDB y persiste la sesión en `meta.session`. No hay servidor, recuperación de contraseña ni seguridad real; `crypto.subtle` requiere HTTPS o `http://localhost`.
- **Cuentas demo sembradas:**

  | Rol | Email | Contraseña |
  | --- | --- | --- |
  | Administrador | `admin@bonsai.local` | `Admin1234!` |
  | Cliente | `cliente@bonsai.local` | `Cliente1234!` |

- **Rutas protegidas:** `/cuenta`, `/checkout` y `/pedido/:id` requieren sesión (sin sesión redirigen a `/entrar?next=...` y vuelven tras el login). `/admin` requiere rol admin; un cliente ve «Acceso denegado». Al iniciar sesión, el carrito y los favoritos de invitado se fusionan con los de la cuenta (con tope de stock).
- **Checkout simulado:** `/checkout` pide contacto, dirección y método de envío (**estándar 15,00 USD** / **exprés 30,00 USD**). El **cupón demo `BONSAI10`** descuenta el 10%. No se piden datos de tarjeta: el pago es simulado. Al confirmar se crea el pedido `BNS-XXXX` de forma atómica (valida y descuenta stock, guarda snapshot, vacía el carrito); la confirmación queda en `/pedido/BNS-XXXX` con botones para compartir el resumen por WhatsApp o email.
- **Mi cuenta:** `/cuenta` muestra perfil, favoritos e historial de pedidos con estado.
- **El invernadero:** `/admin` (solo admin) es el panel de administración local descrito en la sección siguiente.
- **Limitaciones:** todo vive en el IndexedDB de **este navegador**: borrar datos del navegador, usar otro navegador/dispositivo o abrir en modo privado pierde cuentas, pedidos y carrito. Para volver al estado inicial: botón «Restablecer datos demo» en `/admin` → Datos, o eliminar la base (ver «Resetear IndexedDB» arriba) y recargar.

## El invernadero (administración local)

- **Acceso por rol:** `/admin` requiere sesión con rol `admin`. Un cliente autenticado que abre `/admin` ve «Acceso denegado» con un enlace a `/cuenta`, sin KPIs, tablas ni acciones administrativas. El header muestra el enlace «Invernadero» solo para administradores, con estado activo (`is-active` y `aria-current="page"`) cuando la ruta es `/admin`; los clientes no ven ningún acceso administrativo.
- **Aterrizaje tras iniciar sesión o registrarse:** sin parámetro `next`, un admin aterriza en `/admin` y un cliente en `/cuenta`. Un `next` interno válido se respeta (por ejemplo, `/entrar?next=/cuenta` lleva al admin a `/cuenta`); las rutas externas o mal formadas se descartan y se usa el aterrizaje por rol.
- **Relación con `/cuenta`:** `/cuenta` sigue siendo el espacio personal del administrador (perfil, favoritos, pedidos). Allí ve el CTA «Entrar al invernadero» hacia `/admin`, también solo para admins.
- **Secciones y URL:** el panel se organiza en `Resumen`, `Productos`, `Categorías`, `Guías`, `Contenido`, `Cupones`, `Pedidos` y `Datos`. La sección activa se guarda en el parámetro `seccion` (`/admin?seccion=productos|categorias|guias|contenido|cupones|pedidos|datos`); al recargar se mantiene la sección y una URL con `seccion` desconocida (o sin parámetro) cae en `Resumen`. La navegación usa botones nativos accesibles: se recorre con Tab, se activa con Enter o Espacio, marca el elemento activo con `aria-current="page"` y respeta `prefers-reduced-motion`.
- **Hero y KPIs:** el hero «El invernadero» saluda al admin por su nombre y muestra seis indicadores calculados con datos reales de IndexedDB (nunca hardcodeados):
  1. **Pedidos por atender:** pedidos en estado `pendiente` o `confirmado`.
  2. **Ingresos:** suma en USD de los pedidos cuyo estado no es `cancelado`.
  3. **Productos publicados:** publicados sobre el total de productos (borradores y archivados incluidos en el total).
  4. **Stock bajo:** productos con estado `publicado` y stock ≤ 2.
  5. **Guías publicadas:** guías `publicado` sobre el total de guías.
  6. **Cupones activos:** cupones con `active: true` sobre el total de cupones.

  Los KPIs se recalculan al refrescar los datos administrativos y persisten tras recargar `/admin`.
- **Acciones rápidas:** «Nuevo producto», «Nueva guía» y «Nueva categoría» fijan la sección correspondiente y el parámetro transitorio `accion` (`?seccion=productos&accion=nuevo-producto`, `?seccion=guias&accion=nueva-guia`, `?seccion=categorias&accion=nueva-categoria`) para abrir el editor correspondiente.
- **Aviso de administración local:** visible en todas las secciones, indica que los cambios se guardan solo en el IndexedDB de este navegador, que no hay backend multiusuario ni sincronización entre dispositivos y que el respaldo JSON de la sección **Datos** es la vía para mover los datos entre navegadores.
- **Pedidos y Datos:** la sección **Pedidos** lista los pedidos confirmados y permite cambiar su estado (cancelar repone el stock y es un estado terminal). La sección **Datos** conserva «Restablecer datos demo» (seed v2, conserva usuarios, pedidos, contador, leads y sesión) y la exportación/importación JSON (esquema v2 al exportar, acepta v1 y v2 al importar, conserva la sesión e importa de forma atómica); tras importar o restablecer se refrescan el panel, la tienda, el carrito, los favoritos y la sesión sin recargar la página.
- **Estados y estilos:** cada sección contempla carga (`role="status"`), error de almacenamiento con botón «Reintentar» (`role="alert"`) y estados vacíos en español. Los estilos nuevos viven en `src/styles/greenhouse.css` con prefijo `.bonsai-greenhouse-*` (sin redefinir clases del template), son responsivos sin desbordamiento horizontal a 360, 768 y 1440 px y muestran foco visible.
- **Alcance local:** igual que el resto de la demo, el panel no tiene backend ni sincronización; los cambios solo existen en este navegador y se pierden al borrar sus datos. No hay multiusuario ni permisos reales más allá de la sesión local.

## Biblioteca de imágenes y selector

- **Assets locales:** las imágenes disponibles viven en `public/images/bonsai/`: 90 fotografías de bonsáis en la raíz (por ejemplo `/images/bonsai/olivo.jpg` y sus variantes `-2`/`-3`) y 4 fotos del equipo en `public/images/bonsai/team/` (`team-1.jpg` a `team-4.jpg`). Se sirven desde el mismo origen de la app como `/images/bonsai/...`.
- **Manifiesto estático:** `src/lib/mediaLibrary.ts` declara todas las imágenes (94 entradas) agrupadas en «Bonsáis» y «Equipo», con nombre de archivo y ruta. Si agregás, quitás o renombrás archivos en `public/images/bonsai`, actualizá el manifiesto (`MEDIA_GROUPS`/`ROOT_FILES`/`TEAM_FILES`) para que aparezcan en el selector; no se listan directorios ni se hacen peticiones extra en runtime. `searchMediaLibrary()` y `groupMediaAssets()` filtran por nombre o ruta sin distinguir mayúsculas y agrupan los resultados.
- **Selector reutilizable (`MediaPicker`):** `src/components/admin/MediaPicker.tsx` ofrece la biblioteca agrupada con miniaturas `loading="lazy"`, búsqueda con contador y estado vacío en español con «Limpiar búsqueda», selección simple (aplica la imagen al elegirla) o múltiple ordenada (galería, con lista de seleccionadas y confirmación). Se abre como modal, atrapa el foco, se cierra con Escape y devuelve el foco al control que lo abrió; dentro de un editor modal funciona como diálogo apilado sin que Escape cierre el editor de abajo.
- **Formatos y URL manual:** se aceptan rutas locales bajo `/images/bonsai/` con extensión de imagen (`jpg`, `jpeg`, `png`, `webp`, `gif`, `avif`, `svg`) y URLs absolutas `http://` o `https://` válidas. Se rechazan valores vacíos, rutas relativas o fuera de `/images/bonsai/`, URLs mal formadas y esquemas `data:`, `blob:` o `javascript:`, mostrando el error en español en el selector mediante `validateImageRef`. La URL válida muestra vista previa y se incorpora como string al valor del campo; las imágenes persistidas y los respaldos JSON guardan solo esa ruta o URL, nunca base64 ni binarios.
- **Subida simulada:** el selector acepta archivos `image/jpeg`, `image/png`, `image/webp` o `image/gif` de hasta 5 MB. Un archivo válido se muestra en una vista previa temporal creada con `URL.createObjectURL` (sin `FileReader` ni base64) y etiquetada como **subida simulada**: no se envía a ningún servidor, no se asigna al valor del formulario ni se guarda en IndexedDB; al cambiar de archivo, cerrar el selector o desmontarlo se revoca el object URL y la vista previa desaparece. Un MIME no admitido o un archivo mayor a 5 MB muestra el motivo en español y no genera vista previa ni altera el campo. Para guardar una imagen hay que elegir una de la biblioteca o aplicar una URL válida.

## Productos y categorías en El invernadero

- **Listado de productos (`/admin?seccion=productos`):** muestra todos los productos sin filtrar por estado (borrador, publicado y archivado) con imagen, nombre, slug/especie, categoría, precio formateado, stock, estado y acciones. La búsqueda filtra por nombre, slug o especie sin distinguir mayúsculas, y se combina con los filtros de estado, categoría y stock (**bajo 1–2** o **agotado 0**), además de la búsqueda. El contador indica `Mostrando X de Y productos`; «Limpiar filtros» restablece búsqueda y filtros sin recargar. Si no hay coincidencias se muestra un estado vacío en español con «Limpiar filtros»; si el catálogo está vacío se ofrece «Crear primer producto». En pantallas angostas la tabla se desplaza dentro de su propio contenedor sin generar desbordamiento horizontal de la página.
- **Alta y edición:** «Nuevo producto» (en la sección o en las acciones rápidas del hero) abre el editor modal. La acción rápida fija `accion=nuevo-producto` y lo retira de la URL con `replace` al cerrar el editor. Se validan en español nombre obligatorio, slug `^[a-z0-9-]+$` único (error «Ese slug ya está en uso. Elige otro.»), categoría existente, precio y precio comparado opcionales en USD convertidos a centavos enteros ≥ 0, stock entero ≥ 0, dificultad válida (`principiante`, `intermedio`, `avanzado`), edad/altura enteras ≥ 0 y al menos una imagen válida. La galería se elige con `MediaPicker` en modo múltiple, se guarda en orden (la primera es la principal) y permite subir, bajar o quitar imágenes. Los errores se muestran junto al campo y no persisten cambios. Un producto nuevo se guarda siempre como `borrador` con `createdAt` y `updatedAt`; editar conserva estado y `createdAt`, actualiza `updatedAt` y, si estaba publicado, el cambio se refleja en la tienda.
- **Ciclo editorial:** cada fila ofrece solo las transiciones válidas para su estado actual: desde `borrador`, **Publicar** y **Archivar**; desde `publicado`, **Pasar a borrador** y **Archivar** (además de **Ver en tienda**); desde `archivado`, **Publicar** y **Pasar a borrador**. Cada transición persiste el nuevo estado y `updatedAt`, actualiza los KPIs y refresca catálogo, Home, búsqueda, relacionados y `/cuenta` sin recargar. Al despublicar o archivar, el producto deja de ser visible y comprable; los pedidos históricos conservan su snapshot intacto y la API rechaza estados inválidos o repetidos.
- **Duplicar:** crea una copia en estado `borrador` con nuevo `id`, `createdAt` y `updatedAt`, nombre con sufijo `(copia)` o `(copia 2)`, `(copia 3)`… y slug único derivado `${slug}-copia`, `${slug}-copia-2`, etc. El original no se modifica y el editor se abre directamente sobre la copia para ajustarla.
- **Stock rápido en la tabla:** cada fila tiene un campo numérico con botón de guardado (o Enter). Solo acepta enteros ≥ 0; `-1`, `1.5` o texto muestran «Escribe un stock entero mayor o igual a 0.», restauran el valor anterior y no modifican IndexedDB. Un valor válido persiste `stock` y `updatedAt`, refresca los KPIs (incluido **Stock bajo**, que cuenta publicados con stock ≤ 2) y la disponibilidad pública: con stock 0 la tarjeta muestra «Agotado», la compra rápida queda deshabilitada y la ficha pública indica agotado.
- **Vista previa y «Ver en tienda»:** «Vista previa» abre un modal identificado como **Vista previa administrativa** con la ficha completa y un aviso del estado del producto, sin cambiar su estado. «Ver en tienda» aparece únicamente en productos `publicado` y navega a `/producto/:slug`; un borrador o archivado puede previsualizarse en el panel, pero la ruta pública responde «Bonsái no encontrado» y no aparece en catálogo, Home ni búsqueda.
- **Eliminación segura:** «Eliminar» pide confirmación explícita advirtiendo que la acción es **irreversible** y muestra destacada la **Alternativa segura recomendada: archivar** con el botón «Archivar en lugar de eliminar» (si el producto ya está archivado se indica que puede conservarse sin borrarlo). Cancelar no cambia nada. «Eliminar definitivamente» borra el producto de `products` y de la tabla, elimina sus referencias en `cartItems` y `favorites`, y no toca `orders`: los pedidos existentes siguen mostrando nombre, imagen, precio y cantidad del snapshot original en `/cuenta` y el detalle de pedido.
- **Categorías (`/admin?seccion=categorias`):** lista las categorías ordenadas por `order` y nombre, con imagen, slug, descripción y cantidad de productos asociados en cualquier estado. «Nueva categoría» (sección o acción rápida, que fija `accion=nueva-categoria` y lo retira al cerrar) abre el editor modal con nombre obligatorio, slug `^[a-z0-9-]+$` único, descripción, imagen elegida con `MediaPicker` en modo simple y orden entero ≥ 0; los errores se muestran en español sin persistir. Los cambios de nombre o imagen se reflejan en filtros del catálogo, Home y formulario de producto, y los productos asociados conservan su `categoryId`.
- **Reordenar y eliminar categorías:** los botones **Subir**/**Bajar** guardan un orden normalizado 0..n-1 en una transacción y el nuevo orden persiste al recargar y se refleja en los filtros del catálogo, Home y el selector de productos. Si cualquier producto (publicado, borrador o archivado) referencia la categoría, la eliminación se bloquea: el modal muestra «No se puede eliminar “…”» con el número de productos dependientes y la indicación de reasignarlos o eliminarlos antes, sin botón de confirmación (el repositorio también rechaza la operación con el mismo conteo). Tras reasignar o eliminar esos productos, una categoría sin dependencias se elimina con confirmación irreversible y no deja productos con categorías inexistentes.

## Cupones en El invernadero

- **Listado y resumen (`/admin?seccion=cupones`):** muestra todos los cupones del store `coupons` con su código normalizado, porcentaje de descuento, estado **Activo** o **Inactivo** y acciones **Editar valor**, **Activar/Desactivar** y **Eliminar**. Encima de la tabla se muestra el resumen en español (`1 cupón activo de 1 total`, `0 cupones activos de 0 totales`, etc.), que se actualiza junto con el KPI **Cupones activos** del hero sin recargar. Si no existe ningún cupón se muestra un estado vacío con el botón **Crear primer cupón**.
- **Creación y normalización:** «Nuevo cupón» abre el editor modal. El código se normaliza con `trim` y mayúsculas antes de validar y persistir, por lo que ` primavera15 ` se guarda como `PRIMAVERA15`. Debe cumplir `^[A-Z0-9][A-Z0-9_-]{2,23}$` (3 a 24 caracteres, empezando por letra o número, sin espacios ni caracteres inválidos) y ser único entre todos los cupones; intentar crear `bonsai10` con `BONSAI10` existente muestra «Ya existe un cupón con ese código. Elige otro.» y no modifica el original. El valor debe ser un entero entre 1 y 100 (error «Escribe un descuento entero entre 1 y 100.» para `0`, `101`, decimales o no numéricos); el tipo siempre es porcentual (`percent`). Se elige si nace activo o inactivo y todos los errores se muestran en español sin crear el registro.
- **Edición, activación y desactivación:** «Editar valor» abre el mismo modal con el código en modo solo lectura (es inmutable tras la creación) y permite cambiar únicamente el porcentaje, validado como entero 1–100; el cambio se persiste de inmediato y los descuentos nuevos se calculan con el valor actualizado, mientras los pedidos ya creados conservan su descuento. «Desactivar» y «Activar» cambian `active` en IndexedDB y refrescan listado, resumen, KPIs y superficies públicas; un cupón inactivo permanece en el listado con la etiqueta **Inactivo** y puede reactivarse después. Los cambios persisten al recargar `/admin`.
- **Eliminación con confirmación:** «Eliminar» pide confirmación explícita en un modal que advierte que la acción es irreversible y que los pedidos existentes conservan su código, descuento y total. Cancelar no altera nada; **Eliminar cupón** borra el registro del store `coupons` y el checkout deja de aceptarlo. Los pedidos ya creados no se modifican: siguen mostrando su `couponCode`, `discountCents` y `totalCents` originales en `/cuenta`, `/pedido/:id` y en IndexedDB.
- **Checkout y revalidación atómica:** el checkout acepta únicamente cupones existentes, activos, de tipo porcentual y con valor entero 1–100. El código ingresado se normaliza (por ejemplo `bonsai10` → `BONSAI10`), el campo pasa a mostrar el código normalizado y el resumen calcula el descuento en centavos sobre el subtotal de ítems válidos junto con el total resultante. Un código inexistente muestra «El cupón ingresado no existe.»; un cupón inactivo o inválido muestra «El cupón BONSAI10 no es válido o no está activo.» sin aplicar descuento ni alterar el total. Al confirmar el pedido, `createOrder` revalida el cupón dentro de la misma transacción atómica que valida productos, stock y crea el pedido: si fue desactivado o eliminado después de aplicarlo, se rechaza con un mensaje en español, no se crea ningún pedido, el stock no cambia y el carrito se conserva; el descuento visual se limpia. Si el cupón sigue vigente, el pedido guarda el código normalizado y el descuento recalculado en centavos y los conserva aunque el cupón se edite o elimine después.

## Guías en El invernadero y páginas públicas

- **Listado administrativo (`/admin?seccion=guias`):** muestra todas las guías sin filtrar por estado, con miniatura, título, slug, categoría, autor, estado (`Borrador` o `Publicado`), marca **Destacada** cuando corresponde, fecha de última actualización (`updatedAt`) y acciones **Editar**, **Previsualizar**, **Publicar/Despublicar** y **Eliminar**. El contador del encabezado y el KPI **Guías publicadas** se recalculan al guardar, publicar o despublicar sin recargar. La acción rápida «Nueva guía» fija `?seccion=guias&accion=nueva-guia`, abre el editor y retira `accion` de la URL con `replace` al cerrarlo. Si no hay guías se muestra un estado vacío con «Crear primera guía».
- **Editor de guías:** el modal de alta y edición pide título y slug (el slug se genera automáticamente desde el título mientras no se edite a mano), extracto, categoría (con sugerencias de las categorías ya usadas en guías), autor, tiempo de lectura, imagen elegida con `MediaPicker` en modo simple y la casilla **Destacada**. El slug debe cumplir `^[a-z0-9-]+$` y ser único; un duplicado muestra «Ese slug ya está en uso. Elige otro.» sin modificar otras guías. Las guías nuevas siempre nacen en `borrador`; guardar un borrador solo exige título y slug válidos, y conserva el contenido aunque falten campos de publicación. Editar una guía publicada conserva su estado `publicado` y revalida todos los campos de publicación.
- **Bloques de contenido:** el cuerpo se compone de bloques ordenados de tipo `paragraph` (párrafo), `heading` (encabezado) y `list` (lista con ítems). Se pueden agregar bloques, quitarlos, moverlos hacia arriba o abajo y, en las listas, agregar, editar o quitar ítems. El orden se persiste en `body` y se renderiza siempre como texto literal: el contenido se muestra como texto, sin interpretar HTML ni inyectar scripts. Al publicar se exige al menos un bloque y que cada bloque tenga texto o ítems no vacíos; los errores se muestran en español, junto al campo o al bloque, sin persistir ni publicar.
- **Reglas de publicación y fechas:** publicar exige además extracto, imagen válida, categoría, autor, tiempo de lectura y bloques válidos. La primera publicación asigna `publishedAt` con la fecha y hora actuales; al despublicar la guía pasa a `borrador`, deja de ser pública y conserva su contenido y `publishedAt`. Al republicar se conserva el `publishedAt` original. Guardar, publicar, republicar y despublicar actualizan `updatedAt`; las fechas del seed pueden venir como fecha de calendario y la interfaz las formatea en español.
- **Vista previa administrativa:** «Previsualizar» en la tabla abre la guía guardada y «Vista previa» en el editor muestra el formulario actual aunque tenga cambios sin guardar. Ambas usan la misma presentación que el detalle público (`ArticleBody` y `GuideArticleView`) dentro de un modal con el rótulo visible **VISTA PREVIA ADMINISTRATIVA** y un aviso de estado; previsualizar no guarda cambios, no cambia el estado y no expone borradores en `/guias/:slug`.
- **Eliminación con confirmación:** «Eliminar» pide confirmación en un modal advirtiendo que la acción es irreversible y que la guía desaparecerá del listado administrativo, `/guias`, `/guias/:slug`, Home y `/cuenta`; cancelar no cambia nada. Confirmar elimina solo esa guía del store `articles` sin afectar a las demás guías ni al resto de los datos.
- **Listado público `/guias`:** muestra únicamente guías `publicado`, ordenadas primero por **Destacada** y luego según `compareArticles` (`publishedAt` descendente con `createdAt` como respaldo). Cada tarjeta incluye imagen, marca **Destacada** cuando corresponde, título, extracto, categoría, autor, tiempo de lectura y fecha de publicación formateada. Si no hay guías publicadas se muestra un estado vacío en español con enlaces al catálogo y al inicio, y el título del documento se actualiza por ruta.
- **Detalle público `/guias/:slug`:** resuelve solo guías publicadas, muestra categoría, título, extracto, autor, fecha, tiempo de lectura, imagen y el cuerpo renderizado con `ArticleBody` como texto literal, actualiza el título del documento y lista hasta tres guías publicadas relacionadas de la misma categoría (excluyendo la actual). Un borrador, una guía despublicada o un slug inexistente responde **«Guía no encontrada»** con un enlace a `/guias`.
- **Home y `/cuenta`:** ambas superficies consumen solo guías publicadas, ordenadas por destacadas y fecha, enlazan al detalle `/guias/:slug` y nunca muestran borradores ni enlaces a ellos. Al despublicar o eliminar una guía desaparece de ambas sin recargar; si ya no queda ninguna publicada, la sección se omite o muestra su estado vacío correspondiente. En `/cuenta` se muestran hasta tres guías publicadas.

## Contenido de la Home y contacto

- **Subsecciones y carga (`/admin?seccion=contenido`):** la sección **Contenido** ofrece las subsecciones `Hero`, `Servicios`, `Contadores`, `Beneficios`, `Equipo`, `Socios` y `Contacto`, cargadas desde `meta.content` en IndexedDB. Cambiar de subsección muestra los valores persistidos de la nueva sección sin modificar las demás; cada subsección se guarda de forma independiente con `saveHomeSection`, que valida y reemplaza solo esa clave de `meta.content` en una transacción atómica. Guardar una sección nunca altera las otras seis.
- **Colecciones e imágenes:** `Hero`, `Servicios`, `Contadores`, `Beneficios`, `Equipo` y `Socios` permiten agregar ítems con un `id` único, eliminarlos y reordenarlos con **Subir**/**Bajar**. El orden de la lista se respeta en la vista previa y en la Home pública tras guardar. Las diapositivas del hero y los miembros del equipo eligen su imagen con `MediaPicker` en modo simple (biblioteca local, URL válida o subida simulada) y exigen texto alternativo; los servicios y beneficios eligen su icono de una lista cerrada con los iconos conocidos del template (`HOME_ICONS`).
- **Validaciones en español:** antes de persistir se exige al menos un ítem en cada colección y textos obligatorios no vacíos (título, destacado, subtítulo y alt en hero; icono, título y descripción en servicios/beneficios; valor y etiqueta en contadores; nombre, rol, foto y alt en equipo; nombre en socios; descripción, dirección, teléfono y email en contacto). Los contadores aceptan solo enteros ≥ 0 (`-5` y `2.5` muestran «Escribe un número entero mayor o igual a 0.»), los iconos deben pertenecer a `HOME_ICONS`, las imágenes deben ser referencias válidas y el email de contacto debe tener formato válido. Los errores aparecen junto al campo o como aviso de la colección, sin modificar `meta.content` ni la tienda pública.
- **Vista previa fiel:** cada subsección muestra una vista previa que reutiliza los componentes reales de la Home (`HeroSlider` con selector de diapositiva, `ServicesCounters`, `BenefitsSection`, `TeamSection`, `PartnersSlider`) con el borrador actual, incluso antes de guardar. En **Contacto** la vista previa reproduce el bloque del Footer y la tarjeta de asesoría de `/cuenta`. La vista previa se actualiza al editar o reordenar ítems, no guarda cambios y no afecta a la Home ni al Footer públicos.
- **Guardado, descarte y cambio de subsección:** un indicador visible (**Cambios sin guardar** / **Sin cambios pendientes**) y un punto en la subsección activa señalan si el borrador difiere de lo persistido. **Guardar sección** valida, persiste solo esa sección y refresca la tienda pública sin recargar; al recargar `/admin` se ven los valores guardados. **Descartar cambios** pide confirmación y restaura el editor y la vista previa a los valores persistidos de la subsección sin tocar IndexedDB. Si se intenta cambiar de subsección con cambios pendientes, un modal permite **Descartar y cambiar** o **Permanecer aquí**; al permanecer, los cambios editados siguen intactos.
- **Propagación a la Home:** tras guardar una sección, la Home pública refleja el nuevo contenido y conserva el orden de secciones y estilos originales del template sin recargar la aplicación. En particular, el contacto guardado actualiza de inmediato la descripción, dirección, teléfono y email del Footer y de la tarjeta de asesoría de `/cuenta`, junto con los enlaces `tel:` y `mailto:` normalizados, sin recargar y sin alterar las demás secciones de la Home.

## Alcance de la Fase 0

Incluido:

- Shell SPA con tema Homzen cargado sin 404 y sin scripts prohibidos
- Capa IndexedDB con esquema completo, seed versionado (30 productos y 5 categorías) y repositorios de productos/categorías/settings
- Header, Footer, Home con grilla de tarjetas `homeya-box` (30 productos del seed), 404 estilizada
- Menú móvil básico (abre/cierra por botón, backdrop y enlace a Inicio)
- Aviso con botón “Reintentar” si IndexedDB no está disponible
- 30 imágenes de bonsáis para el seed y su script generador
- `vercel.json` y documentación

Pendiente o fuera de alcance (fases siguientes):

- Deploy en Vercel: tareas 6.4 y 6.5, postergadas al cierre de la Fase 5
- Fase 1 (`port-home-theme`): Home completa espejo (hero, tabs, sliders, testimonios, equipo, guías, partners), Swiper vendor, comportamientos nativos (preloader, header fijo, modales, animaciones), rutas provisionales `/catalogo` y `/guias`
- Fase 2 (`catalog-detail-cart`): catálogo con filtros, detalle, favoritos, carrito, toasts
- Fase 3 (`checkout-account-admin`): implementada (cuenta demo, checkout/pedidos y admin local; ver la sección anterior)
- Fase 4 (`content-and-polish`): guías, contacto/newsletter, banner de demo, SEO por ruta, accesibilidad, WebP y lazy
- Fase 5 (`qa-deploy-commercial`): Playwright, Lighthouse, deploy de producción, guion comercial

Los enlaces del Header y Footer a secciones futuras (Catálogo, Guías, Nosotros, Contacto, Entrar, Registro) son placeholders que no navegan.

## Deploy en Vercel

El proyecto se despliega desde la raíz de `bonsai-demo/` (Root Directory = `bonsai-demo` si el repo incluye carpetas superiores).

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- `vercel.json` incluye el rewrite SPA `/(.*) → /index.html` y cabeceras de caché: `/assets/(.*)` inmutable un año e `/index.html` sin caché inmutable.

Con Vercel CLI autenticado (el deploy se hará al cerrar la Fase 5):

```bash
npx vercel link
npx vercel          # preview
npx vercel --prod   # producción
```

Sin sesión o token de Vercel el deploy queda pendiente (ver reporte `docs/bootstrap-report.md`).
