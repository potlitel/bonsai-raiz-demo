# coupon-management Specification

## Purpose

Definir la administración local de cupones de descuento porcentual en El invernadero y su vigencia efectiva durante el checkout y la creación atómica de pedidos.

## Requirements

### Requirement: Listado administrativo de cupones

La sección Cupones de `/admin` SHALL listar todos los cupones con código, porcentaje de descuento, estado activo o inactivo y acciones disponibles. SHALL mostrar un estado vacío en español si no existe ninguno y un resumen con el número de cupones activos sobre el total.

#### Scenario: Listado con seed

- **WHEN** el admin abre la sección Cupones con la base recién sembrada
- **THEN** ve el cupón `BONSAI10` con descuento del 10 % y estado activo
- **AND** el resumen indica 1 cupón activo de 1 total

#### Scenario: Sin cupones

- **WHEN** no existe ningún cupón en la base
- **THEN** la sección muestra un estado vacío en español con la acción para crear uno
- **AND** el resumen indica 0 cupones activos de 0 totales

### Requirement: Creación de cupón con código normalizado único

Crear un cupón SHALL normalizar el código eliminando espacios externos y pasándolo a mayúsculas, y SHALL exigir que cumpla `^[A-Z0-9][A-Z0-9_-]{2,23}$`, sea único entre todos los cupones, tenga tipo porcentual y un valor entero entre 1 y 100. Los errores SHALL mostrarse en español sin crear el registro.

#### Scenario: Crear cupón con código en minúsculas

- **WHEN** el admin crea un cupón con código ` primavera15 ` y valor `15`
- **THEN** el cupón se persiste con código `PRIMAVERA15`, tipo porcentual, valor 15 y estado inicial activo o inactivo según lo elegido
- **AND** aparece en el listado administrativo con el código normalizado

#### Scenario: Código duplicado tras normalizar

- **WHEN** existe `BONSAI10` y el admin intenta crear `bonsai10`
- **THEN** se rechaza la creación indicando que el código ya existe
- **AND** el cupón original permanece sin cambios

#### Scenario: Código o valor inválidos

- **WHEN** el admin envía un código con espacios internos o caracteres inválidos, o un valor 0, 101 o decimal
- **THEN** el formulario muestra el error correspondiente en español
- **AND** no se crea ningún cupón

### Requirement: Edición, activación y desactivación de cupones

El admin SHALL poder editar el porcentaje de un cupón existente y activarlo o desactivarlo desde la lista o el formulario. El código SHALL permanecer inmutable una vez creado. Cada cambio SHALL persistirse inmediatamente en IndexedDB y reflejarse en el estado y los KPIs sin recargar.

#### Scenario: Desactivar cupón

- **WHEN** el admin desactiva `BONSAI10`
- **THEN** el cupón queda con `active: false` en IndexedDB y el listado muestra “Inactivo”
- **AND** el KPI de cupones activos disminuye y el cambio persiste tras recargar `/admin`

#### Scenario: Reactivar cupón

- **WHEN** el admin reactiva un cupón inactivo
- **THEN** se persiste `active: true` y vuelve a aceptarse en el checkout
- **AND** el KPI de cupones activos se actualiza

#### Scenario: Editar porcentaje

- **WHEN** el admin cambia el valor de un cupón activo de 10 a 15 y guarda
- **THEN** el nuevo valor se persiste y los descuentos nuevos se calculan con 15 %
- **AND** los pedidos existentes conservan su descuento original

### Requirement: Eliminación de cupón sin afectar pedidos

Eliminar un cupón SHALL solicitar confirmación y SHALL retirarlo de la base para que deje de aceptarse en nuevos checkouts. Los pedidos ya creados SHALL conservar su `couponCode`, descuento y total sin modificarse.

#### Scenario: Eliminar cupón

- **WHEN** el admin confirma la eliminación de un cupón
- **THEN** el cupón desaparece del listado y del store `coupons`
- **AND** ya no puede aplicarse en el checkout

#### Scenario: Pedido histórico con cupón eliminado

- **WHEN** un pedido usó un cupón que luego fue eliminado y se consulta el pedido
- **THEN** el pedido sigue mostrando el código y el descuento aplicados en su snapshot
- **AND** el total del pedido no cambia

### Requirement: Solo los cupones activos se aplican en el checkout

El checkout SHALL aceptar únicamente cupones existentes con `active: true`; un cupón inexistente o inactivo SHALL rechazarse con un mensaje en español sin aplicar descuento. Un cupón activo SHALL aplicar el porcentaje configurado sobre el subtotal de ítems válidos y mostrar el descuento y total resultantes.

#### Scenario: Aplicar cupón activo

- **WHEN** el visitante introduce `bonsai10` en el checkout con un cupón activo del 10 %
- **THEN** se muestra un descuento del 10 % sobre el subtotal de ítems válidos
- **AND** el total refleja el descuento y el cupón normalizado `BONSAI10`

#### Scenario: Cupón inactivo

- **WHEN** el visitante introduce un cupón desactivado en el checkout
- **THEN** se muestra un mensaje en español indicando que el cupón no es válido o no está activo
- **AND** no se aplica descuento ni se altera el total

### Requirement: Revalidación atómica del cupón al crear el pedido

Al confirmar el pedido SHALL revalidarse el cupón contra la base dentro de la operación de creación. Si el cupón fue desactivado o eliminado después de aplicarse, el pedido SHALL rechazarse con un mensaje en español, conservando el carrito y sin crear pedido ni descontar stock.

#### Scenario: Cupón desactivado antes de confirmar

- **WHEN** el visitante aplica un cupón activo y, antes de confirmar, el admin lo desactiva en otra pestaña
- **THEN** al confirmar se muestra un error en español por cupón no disponible
- **AND** no se crea ningún pedido, el stock no cambia y el carrito se conserva

#### Scenario: Cupón eliminado antes de confirmar

- **WHEN** el visitante aplica un cupón y el cupón se elimina antes de la creación del pedido
- **THEN** la confirmación se rechaza con error de cupón inválido
- **AND** no queda ningún registro de pedido ni movimiento de stock

#### Scenario: Confirmación con cupón vigente

- **WHEN** el visitante confirma con un cupón que sigue activo
- **THEN** el pedido se crea con el código normalizado y el descuento recalculado en centavos
- **AND** el pedido persiste el descuento aplicado aunque el cupón se modifique después
