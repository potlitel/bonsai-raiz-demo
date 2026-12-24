# Design

## Context

- Base: `bootstrap-bonsai-demo`, `port-home-theme` y `catalog-detail-cart` aplicados. Ya existen repositorios de productos/categorías/carrito/favoritos, `ownerId = guest | u:<id>`, toasts y seed ampliado.
- Referencia visual: modales `.flat-account` del template y estilos de formularios/tables de `styles.css`.
- Este cambio implementa la **Fase 3** del plan (`demo-auth`, `checkout-orders`, `local-admin`) y cierra el MVP demostrable.

## Goals / Non-Goals

**Goals**
- Login/registro demo con Web Crypto, sesión persistente, roles y rutas protegidas.
- Fusión de carrito/favoritos de invitado al iniciar sesión.
- Checkout simulado con cupón y creación atómica de pedido `BNS-XXXX`, confirmación, historial y compartir resumen.
- Panel `/admin` con CRUD de productos, estados de pedidos, reset de seed y export/import JSON.

**Non-Goals**
- Seguridad real de servidor, recuperación de contraseña, pagos reales y multi-dispositivo.
- Panel de usuarios o cupones administrables; contenido de guías y pulido (Fase 4).

## Decisions

### D1. Autenticación demo (`demo-auth`)

- **Registro:** formulario en `/entrar` (tabs nativos Login/Registro dentro de `.flat-account`), valida nombre, email (formato + unicidad por índice `email`), contraseña ≥ 8 y confirmación. Genera `salt` aleatorio de 16 bytes y deriva `passHash` con PBKDF2-SHA-256, 150.000 iteraciones, 256 bits (`crypto.subtle.importKey` + `deriveBits`), codificados en base64. Si `crypto.subtle` no está disponible (contexto no seguro), muestra un aviso en español y no permite registrar/iniciar sesión.
- **Verificación:** `deriveBits` con el `salt` del usuario y comparación en tiempo constante sobre los bytes. Error genérico “Email o contraseña incorrectos”.
- **Usuario:** `{ id, name, email, passHash, salt, role: 'customer'|'admin', createdAt }`.
- **Sesión:** registro en `meta` clave `session`: `{ userId, createdAt }`; `AuthProvider` la restaura al iniciar y carga el usuario. Logout elimina `meta.session`.
- **Seed de usuarios:** `src/seed/users.json` incluye credenciales demo (contraseña en claro solo en el seed fuente, documentada en README): `admin@bonsai.local` / `Admin1234!` (rol `admin`) y `cliente@bonsai.local` / `Cliente1234!` (rol `customer`). `seedIfNeeded` deriva hash/salt en tiempo de seed (async) y hace `put` solo si el usuario no existe.
- **Rutas protegidas:** componente `ProtectedRoute` con props `requireAdmin`; sin sesión redirige a `/entrar?next=<encodeURIComponent(pathname+search)>`; con sesión `customer` en `/admin` muestra vista de acceso denegado estilizada dentro del layout. Tras login/registro exitoso navega a `next` saneado (solo rutas internas que empiezan con `/`) o a `/cuenta`.
- **Fusión de invitado:** función `mergeGuestData(userId)` en una transacción `readwrite` sobre `cartItems`, `favorites` y `products`: copia cada ítem `guest:*` a `u:<id>:*` sumando cantidades con tope en stock (si el stock es 0 se omite), copia favoritos (si no existe la clave destino) y elimina los registros `guest:*`. Se ejecuta antes de navegar tras login/registro. Si hay un carrito de invitado que no pudo sumarse completo, se informa con toast.

### D2. Checkout y pedidos (`checkout-orders`)

- **Ruta `/checkout`** protegida (login requerido). Formulario con secciones estilo template: contacto (nombre, email, teléfono), dirección (calle, ciudad, código postal, país), método de envío (`standard` 15,00 USD, `express` 30,00 USD; definidos en `src/checkout/shipping.ts`), cupón y pago simulado (única opción `simulado`, sin campos de tarjeta).
- **Cupones:** store `coupons` keyPath `code`; seed `BONSAI10` (`{ code:'BONSAI10', type:'percent', value:10, active:true }`). Se valida con `couponsRepository.getActive(code)` antes de confirmar; descuento `Math.round(subtotalCents * value / 100)`.
- **Totales:** `subtotalCents = Σ priceCents*qty` (precio vigente del producto al confirmar), `discountCents`, `shippingCents`, `totalCents = subtotal - discount + shipping`, todo en centavos enteros.
- **Pedido atómico:** `createOrder(input)` abre una transacción `readwrite` sobre `products`, `orders`, `cartItems`, `meta`:
  1. Lee `meta.orderCounter` (si falta, 0) y calcula `next = counter + 1`, `orderId = 'BNS-' + String(next).padStart(4,'0')`.
  2. Lee los ítems del carrito del usuario (`ownerId` = `u:<id>`) y cada producto; si el carrito está vacío aborta con `CART_EMPTY`; si algún producto falta o `stock < qty` aborta con `INSUFFICIENT_STOCK` (incluye nombre y stock disponible en el error).
  3. Construye snapshot de ítems `{ productId, name, slug, image, priceCents, qty }` y totales; `put` del pedido con `status:'pendiente'`, `ownerId`, `shippingAddress`, `shippingMethod`, `couponCode`, `paymentMethod:'simulado'`, `createdAt`.
  4. `put` de cada producto con `stock = stock - qty`; elimina los `cartItems` del usuario; `put` de `meta.orderCounter = next`.
  5. Si cualquier paso falla, se captura el error y se llama `tx.abort()`; la promesa se rechaza con un error de dominio (`StockError`, `EmptyCartError`).
- **Doble submit:** estado `submitting` deshabilita el botón; aun si llegara una segunda llamada, el carrito ya vacío provoca `CART_EMPTY` sin crear pedido.
- **Confirmación `/pedido/:id`** protegida: carga el pedido; si no existe o `ownerId !== user.id` (y no es admin) muestra vista “Pedido no encontrado” sin filtrar datos. Muestra estado, ítems, totales, dirección y botón “Enviar por WhatsApp” (`https://wa.me/?text=<resumen encodeURIComponent>`, se abre en pestaña nueva) y “Enviar por email” (`mailto:?subject=...&body=...`). El número de WhatsApp destino es opcional desde `meta.content.contact.whatsapp`; si no está definido se usa `wa.me/?text=`.
- **Cuenta `/cuenta`** protegida: datos de perfil, lista de favoritos (reutiliza `FavoritesProvider` + productos), historial de pedidos del usuario (`ordersRepository.listByOwner` por índice `ownerId`, orden fecha desc) con enlace a `/pedido/:id`. Botón cerrar sesión.

### D3. Panel admin (`local-admin`)

- **Acceso:** `/admin` protegida con `requireAdmin`. Layout con tabs nativos: Productos, Pedidos, Datos.
- **Productos:** tabla/listado con imagen, nombre, categoría, precio, stock, featured y acciones editar/eliminar. Formulario `ProductForm` (en modal `.flat-account` o panel inline) con campos: nombre, slug (auto desde nombre, editable, regex `[a-z0-9-]+`), especie, categoría (`<select>` de `categories`), precio USD (input `type="number" step="0.01"`, convertido a centavos con `Math.round(Number*100)`), `compareAtCents?`, stock entero, dificultad, edad, altura, maceta, descripción, imágenes (lista de URLs separadas por coma o texto), `featured` checkbox, `badges`. Validación en español; unicidad de slug vía índice `slug`. `id` nuevo = `crypto.randomUUID()` (o `p-<timestamp>` fallback).
- **Eliminar producto:** transacción `readwrite` sobre `products`, `cartItems`, `favorites` que borra el producto y limpia referencias; los pedidos no se tocan (snapshot histórico).
- **Pedidos:** listado con todos los pedidos (`getAll`), selector de estado con opciones `pendiente`, `confirmado`, `enviado`, `entregado`, `cancelado`. `cancelado` es terminal (se deshabilita el selector); cambiar a `cancelado` desde otro estado repone stock en una transacción `readwrite` sobre `orders` y `products` (suma `qty` de cada ítem si el producto aún existe). El cambio se refleja de inmediato en la vista del cliente.
- **Reset de seed:** botón con confirmación (modal) que llama `resetSeed()`: borra de `products`, `categories`, `articles`, `reviews`, `coupons` los registros que no pertenezcan al seed o los sobrescribe con el seed actual, restaura `meta.settings` y `meta.content`, y ejecuta `seedIfNeeded` forzado; conserva `users`, `orders`, `orderCounter`, `leads` y `session`. Sanea `cartItems`/`favorites` cuyos productos ya no existan. Muestra toast de éxito.
- **Export/Import JSON:**
  - Export: `exportBackup()` lee todos los stores excepto la clave `meta.session` y devuelve `{ app:'bonsai-demo', schemaVersion: CURRENT_DB_VERSION, exportedAt, stores: { products:[...], categories:[...], ... } }`. Se descarga como `bonsai-store-export-YYYYMMDD-HHmm.json` usando `Blob` + `<a download>`.
  - Import: input file + confirmación; parsea JSON, valida `app`, `schemaVersion === 1`, que `stores` tenga todas las claves esperadas y que los registros sean objetos con sus claves primarias; si falla muestra error en español sin tocar la base. Si es válido, abre una transacción `readwrite` sobre todos los stores de datos (`products`, `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles`, `coupons`, `leads`, `meta`), limpia cada store (excepto `meta.session`), inserta los registros y al finalizar recarga los providers; si el usuario de la sesión ya no existe tras importar, se cierra la sesión.

### D4. UI y estilo

- Todo el markup de formularios, modales y botones usa las clases del template (`flat-account`, `bg-surface`, `box-fieldset`, `form-contact style-1`, `tf-btn primary`, `tf-checkbox style-2`, `.box-password` con botones mostrar/ocultar contraseña nativos). Overrides/aditivos mínimos en `src/styles/auth-admin.css` solo para estados y tablas no cubiertos por `styles.css`.
- El header muestra: usuario logueado (nombre), enlace a `/cuenta`, enlace a `/admin` si admin, botón cerrar sesión; sin sesión, enlace a `/entrar`. Los contadores de carrito/favoritos se mantienen.
- Banner informativo en `/entrar` y `/admin` aclarando que el login/datos son locales de demostración.

### D5. Verificación

- `npm run typecheck`, `npm run build`, `npm run preview` + Firefox: registro/login/logout y persistencia; protección de rutas; fusión de carrito de invitado; checkout con cupón, validación de stock y doble submit; pedido y historial; admin CRUD, estado cancelado con reposición, reset y export/import (válido e inválido); sin errores de consola; `openspec validate checkout-account-admin`.

## Risks / Trade-offs

- **Seguridad del login:** el hash protege contra lectura trivial de la contraseña en la base, pero al ser cliente puro no es seguridad real; queda explícito en UI y README. PBKDF2 150k iteraciones puede tardar ~50–150 ms en móviles, aceptable.
- **Crypto en contexto no seguro:** `crypto.subtle` solo existe en `https`/`localhost`; se muestra aviso y se documenta. El deploy Vercel es HTTPS.
- **Atomicidad multi-store en IndexedDB:** una transacción sobre varios stores es atómica si todos están en el mismo origen y scope; se declara el scope completo en cada operación y se aborta explícitamente ante error de dominio.
- **Import/Export:** el formato incluye validación estricta para evitar corrupción; un backup viejo con `schemaVersion` distinta se rechaza con mensaje claro (migraciones futuras se encargan en `onupgradeneeded`).
- **Reposición de stock al cancelar:** si un pedido se canceló y el producto fue eliminado, no se repone (no existe destino); se documenta en el reporte de admin.
