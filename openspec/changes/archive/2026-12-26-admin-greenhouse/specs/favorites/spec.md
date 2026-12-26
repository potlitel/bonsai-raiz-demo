# Spec Delta

## ADDED Requirements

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
