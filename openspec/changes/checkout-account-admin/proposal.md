# Proposal

## Why

El demo ya permite descubrir productos y llenar el carrito, pero para cerrar el MVP demostrable necesita completar el ciclo de compra y la administración local: una cuenta demo, un checkout simulado que cree pedidos reales en IndexedDB, y un panel `/admin` para operar el catálogo y los pedidos. Como no hay backend, el pedido debe ser atómico y el login debe dejar claro que es una simulación local, no seguridad real.

## What Changes

- Implementar `/entrar` con login y registro demo: email + contraseña, hash PBKDF2 con salt vía Web Crypto API, sesión persistente en `meta.session`, roles `customer` y `admin`, logout y rutas protegidas `/cuenta` y `/admin` con redirección a `/entrar?next=...`.
- Sembrar usuarios demo (cliente y admin) con credenciales documentadas y fusionar el carrito de invitado con el del usuario al iniciar sesión.
- Implementar `/checkout` (requiere sesión): dirección de envío, método de envío, cupón demo (`BONSAI10`), pago simulado sin datos reales, resumen y creación de pedido en una única transacción `readwrite` sobre `products`, `orders`, `cartItems` y `meta` que valida stock, descuenta stock, guarda snapshot, limpia carrito del usuario, incrementa `orderCounter` y genera `BNS-0001`.
- Implementar `/pedido/:id` con confirmación, detalle del pedido, estado y botón opcional para compartir el resumen por WhatsApp/mailto; pedido desconocido o de otro usuario muestra vista no encontrada/sin permiso.
- Implementar `/cuenta` con perfil, listado de favoritos y historial de pedidos con estados.
- Implementar `/admin` (solo rol admin): CRUD de productos, listado de pedidos y cambio de estado, reset de datos de seed (conservando usuarios/pedidos o según diseño) y export/import completo de la base en JSON con validación y confirmación.
- **Fuera de alcance**: pagos reales, autenticación de servidor, recuperación de contraseña real, gestión de usuarios avanzada, cupones administrables y contenido de guías (fases siguientes).

## Capabilities

### New Capabilities

- `demo-auth`: registro/login demo local con hash Web Crypto, sesión persistente, roles y protección de rutas.
- `checkout-orders`: checkout simulado con cupón, creación atómica de pedido, validación/descuento de stock, confirmación, historial y compartir resumen.
- `local-admin`: panel de administración local con CRUD de productos, gestión de estados de pedidos, reset de seed y export/import JSON.

### Modified Capabilities

- `shopping-cart`: el carrito de invitado se fusiona con el del usuario al iniciar sesión y se vacía atómicamente al crear el pedido.
- `storefront-shell`: el Header muestra sesión activa, acceso a `/entrar`/`/cuenta`/`/admin` y logout; `/checkout`, `/cuenta` y `/admin` dejan de ser placeholders.
- `local-data-store`: se usan los stores ya previstos (`users`, `orders`, `coupons`, `leads`, `meta`) sin cambiar el esquema v1.

## Impact

- Páginas `LoginPage`, `AccountPage`, `CheckoutPage`, `OrderConfirmationPage`, `AdminPage`; componentes `ProtectedRoute`, `ProductForm`, `OrderStatusSelect`, `ExportImportPanel`.
- Nuevos repositorios/servicios en `src/db/`: `authRepository`, `ordersRepository`, `adminRepository`, `backupRepository`; función transaccional `createOrder`.
- Contexto `AuthProvider` en `src/state/`; hash con `crypto.subtle` (con aviso si el contexto no es seguro/disponible).
- Seed ampliado con usuarios demo y cupón `BONSAI10`.
- `README.md` documenta credenciales demo, alcance del login local y limitaciones de datos por navegador.
- Sin dependencias de runtime nuevas.
