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

### Requirement: Favoritos de productos no publicados

Los registros de `favorites` que apuntan a productos inexistentes o no `publicado` SHALL conservarse en IndexedDB, pero SHALL NOT listarse ni contarse en el contador de favoritos de la UI pública. No se podrá crear un favorito nuevo para un producto no publicado; si el producto vuelve a `publicado`, el favorito existente volverá a mostrarse y contarse sin necesidad de volver a pulsar el corazón.

#### Scenario: Archivar un producto favorito

- **WHEN** un cliente tiene un producto `publicado` en favoritos y el admin lo archiva o pasa a borrador
- **THEN** el registro del favorito permanece en el store `favorites` con su propietario original
- **AND** el producto no aparece en la lista pública de favoritos de `/cuenta` ni suma en el contador

#### Scenario: Republicar un producto favorito

- **WHEN** el admin vuelve a publicar un producto que seguía en favoritos
- **THEN** el favorito reaparece activo en las superficies públicas y vuelve a contarse
- **AND** no se duplica el registro en `favorites`

#### Scenario: Intentar guardar un favorito no publicado

- **WHEN** una tarjeta obsoleta o una acción directa intenta agregar a favoritos un producto en borrador o archivado
- **THEN** la operación se rechaza sin crear ni modificar el registro en `favorites`
- **AND** el contador de favoritos no cambia

#### Scenario: Aislamiento entre propietarios se mantiene

- **WHEN** existen favoritos de un invitado y de un usuario para productos publicados y no publicados
- **THEN** cada sesión solo lista y cuenta los favoritos visibles de su propietario
- **AND** los registros ocultos de ambos propietarios permanecen intactos en IndexedDB
