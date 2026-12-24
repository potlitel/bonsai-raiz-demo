# Spec Delta

## Purpose

Definir el checkout simulado y la gestión de pedidos sobre IndexedDB: cupón, validación, creación atómica del pedido, confirmación, historial y compartición del resumen.

## ADDED Requirements

### Requirement: Carrito fusionado al iniciar sesión

Al iniciar sesión, la aplicación SHALL fusionar los ítems del carrito de invitado (`ownerId` `guest`) con los del usuario (`ownerId` `u:<userId>`) en una transacción sobre `cartItems`, sumando cantidades sin superar el stock disponible y eliminando los ítems de invitado fusionados. Los favoritos de invitado SHALL fusionarse con los del usuario de forma análoga.

#### Scenario: Invitado con carrito inicia sesión

- **WHEN** un invitado tiene 1 unidad del producto A y 1 del B, el usuario tiene 1 del A, e inicia sesión
- **THEN** el carrito del usuario queda con 2 unidades de A (si el stock lo permite) y 1 de B
- **AND** no quedan registros con `ownerId` `guest` para los productos fusionados

### Requirement: Checkout demo con dirección, envío y cupón

La ruta `/checkout` SHALL requerir sesión activa (redirigiendo a `/entrar?next=/checkout` si falta) y solicitar datos de envío, un método de envío con costo en centavos y un cupón demo opcional (`BONSAI10` = 10% de descuento). El pago SHALL ser explícitamente simulado, sin pedir ni almacenar datos reales de tarjeta, y el resumen SHALL mostrar subtotal, descuento, envío y total formateados en USD.

#### Scenario: Aplicar cupón válido

- **WHEN** el usuario en `/checkout` ingresa el cupón `BONSAI10`
- **THEN** el resumen muestra el descuento del 10% del subtotal y el total recalculado en centavos
- **AND** el descuento queda reflejado en el pedido creado

#### Scenario: Cupón inválido

- **WHEN** el usuario ingresa un cupón inexistente
- **THEN** se muestra un mensaje en español indicando que el cupón no es válido
- **AND** los totales no cambian

#### Scenario: Validación del formulario

- **WHEN** el usuario intenta confirmar con campos obligatorios vacíos o email inválido
- **THEN** se muestran errores junto a los campos en español
- **AND** no se crea ningún pedido

### Requirement: Creación atómica del pedido con descuento de stock

Al confirmar el checkout, la aplicación SHALL ejecutar una única transacción `readwrite` sobre `products`, `orders`, `cartItems` y `meta` que valida stock, descuenta stock, guarda el pedido con snapshot de ítems (nombre, precio unitario, imagen, cantidad), totales, envío, cupón, estado inicial `pendiente` y fecha, elimina el carrito del usuario, incrementa `orderCounter` y asigna un `id` con formato `BNS-0001`.

#### Scenario: Checkout exitoso

- **WHEN** el usuario con carrito válido confirma el pedido
- **THEN** se crea un pedido `BNS-XXXX` en `orders` con estado `pendiente` y el snapshot de precios
- **AND** el stock de cada producto se reduce en la cantidad comprada
- **AND** el carrito del usuario queda vacío
- **AND** el usuario es navegado a `/pedido/BNS-XXXX`

#### Scenario: Doble envío del formulario

- **WHEN** el usuario pulsa confirmar dos veces rápidamente
- **THEN** se crea un solo pedido y se descuenta el stock una sola vez

### Requirement: Aborto total del pedido ante fallo

Si cualquier validación falla durante la creación del pedido, la transacción SHALL abortarse sin modificar stock, pedidos, carrito ni contador, y la UI SHALL informar el motivo en español.

#### Scenario: Stock insuficiente al confirmar

- **WHEN** el stock de un producto cambia y ya no alcanza para la cantidad del carrito
- **THEN** la transacción se aborta y se muestra un mensaje de stock insuficiente
- **AND** no existe pedido nuevo, el contador no avanza, el stock no cambia y el carrito se conserva
- **AND** el usuario puede volver al carrito a ajustar cantidades

### Requirement: Confirmación y historial de pedidos

`/pedido/:id` SHALL mostrar la confirmación con número de pedido, estado, ítems, totales, dirección y método de envío, y SHALL ofrecer un botón opcional para compartir el resumen por WhatsApp (`wa.me`) o `mailto` con el texto pre-cargado. `/cuenta` SHALL listar los pedidos del usuario autenticado ordenados por fecha descendente con su estado. Un pedido inexistente o de otro usuario SHALL mostrar una vista de no encontrado/sin acceso sin revelar datos ajenos.

#### Scenario: Confirmación tras checkout

- **WHEN** el usuario llega a `/pedido/BNS-0001`
- **THEN** ve el número de pedido, el total, los ítems y el estado `pendiente`
- **AND** el botón de compartir genera un enlace de WhatsApp o mailto con el resumen del pedido

#### Scenario: Pedido de otro usuario

- **WHEN** un usuario abre la URL de un pedido que pertenece a otro usuario
- **THEN** la aplicación muestra un mensaje de pedido no encontrado o sin acceso
- **AND** no muestra ítems, dirección ni totales del pedido ajeno

#### Scenario: Historial en cuenta

- **WHEN** el usuario entra a `/cuenta` con pedidos previos
- **THEN** se listan sus pedidos con id, fecha, total y estado actual
- **AND** al hacer clic en uno se abre `/pedido/:id`
