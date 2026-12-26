# Spec Delta

## ADDED Requirements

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
