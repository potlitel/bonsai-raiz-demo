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

### Requirement: Ítems no disponibles en el carrito

Los ítems de `cartItems` cuyo producto no exista o no esté en estado `publicado` SHALL mostrarse en `/carrito` con la etiqueta “No disponible”, sin permitir cambiar cantidad ni sumar al subtotal, y con acción para quitarlos. Mientras exista al menos uno, `/carrito` y `/checkout` SHALL bloquear la confirmación e indicar que deben quitarse; al quitarlos todos, el checkout se habilita con los ítems válidos restantes.

#### Scenario: Producto despublicado después de agregarlo

- **WHEN** el carrito contiene un producto y el admin lo pasa a `borrador`
- **THEN** `/carrito` muestra el ítem con “No disponible”, controles de cantidad deshabilitados y sin sumar al subtotal
- **AND** el botón de continuar al checkout queda bloqueado con un mensaje indicando que quite el ítem no disponible

#### Scenario: Carrito mixto

- **WHEN** el carrito tiene un producto publicado y otro no disponible
- **THEN** el subtotal suma únicamente el producto publicado
- **AND** al eliminar el ítem no disponible el subtotal se mantiene y el checkout se habilita

#### Scenario: Checkout directo con ítem no disponible

- **WHEN** el visitante abre `/checkout` con un ítem no disponible en el carrito
- **THEN** la confirmación del pedido está bloqueada y se muestra un mensaje en español
- **AND** no se crea ningún pedido ni se modifica stock

#### Scenario: Producto republicado

- **WHEN** un producto que estaba como no disponible vuelve a `publicado` y sigue en el carrito
- **THEN** el ítem recupera su estado comprable y se recalcula el subtotal
- **AND** el checkout se desbloquea si ya no quedan ítems no disponibles

### Requirement: Validación de publicación al agregar o actualizar el carrito

Agregar un producto o incrementar su cantidad SHALL rechazarse si el producto no existe o no está `publicado`, mostrando un mensaje en español y sin modificar `cartItems`. La edición de cantidad de un ítem no disponible SHALL estar deshabilitada y cualquier intento por código SHALL rechazarse.

#### Scenario: Compra rápida de producto despublicado

- **WHEN** una tarjeta o detalle obsoleto intenta agregar un producto que acaba de pasar a borrador o archivado
- **THEN** la operación se rechaza con un mensaje en español
- **AND** el carrito conserva exactamente sus ítems y cantidades anteriores

#### Scenario: Incrementar cantidad de un producto no publicado

- **WHEN** existe un ítem de un producto no publicado y se intenta aumentar su cantidad
- **THEN** la operación se rechaza y la cantidad permanece igual
- **AND** no se persiste ningún cambio en `cartItems`

### Requirement: Revalidación de publicación al crear el pedido

Al confirmar el checkout, la creación del pedido SHALL releer el estado de cada producto y rechazar la operación si alguno falta o no está `publicado`, con un mensaje en español. El rechazo SHALL ser atómico: no se crea pedido, no se descuenta stock y el carrito se conserva.

#### Scenario: Producto despublicado antes de confirmar

- **WHEN** el visitante tiene el checkout abierto con un producto publicado y el admin lo archiva antes de confirmar
- **THEN** al confirmar se muestra un error en español por producto no disponible
- **AND** no se crea el pedido, el stock del producto no cambia y el carrito conserva sus ítems

#### Scenario: Congelar snapshot solo con publicados

- **WHEN** el checkout se confirma con todos los productos publicados
- **THEN** el pedido se crea con los snapshots de los ítems comprados y descuenta stock
- **AND** si después un producto se despublica o elimina, el pedido mantiene su snapshot y total intactos
