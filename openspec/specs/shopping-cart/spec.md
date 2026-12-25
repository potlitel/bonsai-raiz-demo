# shopping-cart Specification

## Purpose

Definir el carrito de compras persistente del demo sobre IndexedDB: agregado, validación de stock, cantidades, subtotal, feedback visual y estado vacío.

## Requirements

### Requirement: Carrito persistente por propietario

El carrito SHALL almacenarse en el store `cartItems` con clave `${ownerId}:${productId}` e índice `ownerId`, con `productId`, `qty` y `addedAt`. Cada operación (agregar, cambiar cantidad, eliminar) SHALL persistir inmediatamente en IndexedDB de modo que el carrito sobreviva recargas y navegación entre rutas.

#### Scenario: Agregar al carrito y recargar

- **WHEN** el visitante agrega un producto desde el detalle y recarga la página
- **THEN** `/carrito` sigue mostrando el producto con la cantidad elegida
- **AND** el badge del header conserva el total de unidades
- **AND** el registro existe en `cartItems` con `ownerId` `guest`

#### Scenario: Agregar el mismo producto dos veces

- **WHEN** el visitante agrega el mismo producto nuevamente con cantidad 1
- **THEN** el ítem existente incrementa su `qty` en 1 en lugar de duplicar la clave
- **AND** el badge refleja la suma total de unidades

### Requirement: Validación de stock al agregar y actualizar

Al agregar o incrementar cantidad, la aplicación SHALL validar contra el `stock` actual del producto en `products` y SHALL NOT permitir que `qty` supere el stock ni agregar productos con stock 0. Si el stock cambió y el carrito tiene más unidades de las disponibles, la UI SHALL mostrar una advertencia y ofrecer ajustar la cantidad al máximo disponible.

#### Scenario: Incremento hasta el límite

- **WHEN** un producto tiene stock 3 y el carrito tiene 3 unidades
- **THEN** el botón de incrementar queda deshabilitado
- **AND** intentar incrementar por código o teclado no supera 3 unidades

#### Scenario: Stock insuficiente al agregar

- **WHEN** el visitante intenta agregar 5 unidades de un producto con stock 2
- **THEN** se muestra un toast de error indicando stock insuficiente
- **AND** el carrito no se modifica

### Requirement: Página de carrito con resumen

La ruta `/carrito` SHALL listar los ítems del propietario activo con miniatura, nombre, precio unitario, control de cantidad nativo (`-`, input, `+`), subtotal por línea y botón eliminar; SHALL mostrar el subtotal general formateado en USD y un botón para continuar al checkout. Los cálculos SHALL hacerse en centavos enteros.

#### Scenario: Cálculo de subtotal

- **WHEN** el carrito tiene 2 unidades de un producto de `priceCents: 18500` y 1 de `priceCents: 4500`
- **THEN** el subtotal por línea muestra `370,00 US$` y `45,00 US$`
- **AND** el subtotal general muestra `415,00 US$`

#### Scenario: Carrito vacío

- **WHEN** el carrito no tiene ítems o se elimina el último
- **THEN** `/carrito` muestra un estado vacío estilizado con el tema y un enlace a `/catalogo`
- **AND** el badge del header desaparece o muestra 0

### Requirement: Eliminación de ítems

El carrito SHALL permitir eliminar un ítem completo con feedback visual inmediato y persistencia; si se elimina el último ítem, el estado vacío SHALL mostrarse sin recargar.

#### Scenario: Eliminar ítem

- **WHEN** el visitante pulsa el botón eliminar de un ítem
- **THEN** el ítem desaparece de la lista y de `cartItems`
- **AND** el subtotal se recalcula
- **AND** tras recargar el ítem no reaparece

### Requirement: Contador del header y compra rápida

El header SHALL mostrar un contador de unidades del carrito actualizado en tiempo real. Las tarjetas del catálogo y la Home SHALL ofrecer compra rápida (agregar 1 unidad) respetando stock y mostrando toast de confirmación.

#### Scenario: Compra rápida desde tarjeta

- **WHEN** el visitante pulsa el botón de agregar rápido en una tarjeta con stock disponible
- **THEN** el carrito suma 1 unidad y el contador del header se actualiza
- **AND** aparece un toast de confirmación con el nombre del producto

#### Scenario: Compra rápida sin stock

- **WHEN** el visitante intenta la compra rápida en una tarjeta con stock 0
- **THEN** la acción no modifica el carrito y se informa que el producto está agotado
