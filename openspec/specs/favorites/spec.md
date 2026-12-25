# favorites Specification

## Purpose

Definir los favoritos persistentes en IndexedDB, con propietario invitado o usuario, feedback visual y contador en el header.

## Requirements

### Requirement: Persistencia de favoritos por propietario

Los favoritos SHALL almacenarse en el store `favorites` con clave `${ownerId}:${productId}` e índice `ownerId`, donde `ownerId` es `guest` para visitantes no autenticados o `u:<userId>` para usuarios autenticados. Alternar favorito SHALL insertar o eliminar el registro en IndexedDB y sobrevivir recargas.

#### Scenario: Agregar favorito como invitado

- **WHEN** un visitante no autenticado pulsa el corazón de una tarjeta de producto
- **THEN** el store `favorites` contiene el registro `guest:<productId>`
- **AND** el corazón se muestra activo y el contador del header aumenta
- **AND** tras recargar la página el favorito sigue activo

#### Scenario: Quitar favorito

- **WHEN** el visitante vuelve a pulsar el corazón del mismo producto
- **THEN** el registro se elimina de `favorites`
- **AND** el corazón vuelve a su estado inactivo y el contador disminuye

### Requirement: Acceso a favoritos desde tarjetas y detalle

Cada tarjeta `homeya-box` y la ficha de producto SHALL mostrar un control de favorito con estado accesible (`aria-pressed`), operable con clic y teclado, que no dispare la navegación de la tarjeta al pulsarse.

#### Scenario: Corazón en tarjeta no navega

- **WHEN** el visitante pulsa el botón de favorito dentro de una tarjeta del catálogo
- **THEN** el favorito se alterna sin navegar al detalle del producto
- **AND** el botón refleja `aria-pressed="true"`

### Requirement: Aislamiento y fusión futura

Los favoritos de invitado SHALL NOT mezclarse con los de un usuario autenticado. En la Fase 3, al iniciar sesión, los favoritos de invitado SHALL fusionarse con los del usuario y el propietario `guest` SHALL quedar limpio según el diseño de esa fase. En esta fase la UI de `/cuenta` puede ser provisional, pero el almacenamiento ya SHALL separar propietarios.

#### Scenario: Favoritos separados por propietario

- **WHEN** existen favoritos con `ownerId` `guest` y con `ownerId` `u:u1`
- **THEN** la sesión activa muestra solo los favoritos de su propietario
- **AND** los registros del otro propietario permanecen intactos en `favorites`
