# Spec Delta

## ADDED Requirements

### Requirement: Ficha pública limitada a productos publicados

La ruta `/producto/:slug` SHALL resolver únicamente productos con `status: 'publicado'`. Si el slug pertenece a un producto en `borrador` o `archivado`, o no existe, SHALL mostrar “Bonsái no encontrado” con enlace a `/catalogo` sin exponer nombre, precio, imágenes ni descripción. Los productos relacionados SHALL ser también únicamente publicados.

#### Scenario: Producto publicado visible

- **WHEN** el visitante abre `/producto/:slug` de un producto en estado `publicado`
- **THEN** se muestra su ficha completa con galería, precio, stock y acciones de compra
- **AND** el comportamiento existente de cantidad, favorito y feedback se mantiene

#### Scenario: Borrador o archivado no encontrado

- **WHEN** el visitante abre directamente `/producto/:slug` de un producto en `borrador` o `archivado`
- **THEN** la página muestra “Bonsái no encontrado” con enlace a `/catalogo`
- **AND** no se renderizan ni filtran en la interfaz los datos internos del producto

#### Scenario: Despublicar con la ficha abierta

- **WHEN** el admin pasa a borrador un producto y el visitante recarga `/producto/:slug`
- **THEN** la ficha muestra “Bonsái no encontrado”
- **AND** no aparecen errores no controlados en consola

#### Scenario: Relacionados solo publicados

- **WHEN** un producto publicado pertenece a una categoría con productos publicados, en borrador y archivados
- **THEN** la sección de relacionados muestra hasta 4 productos publicados de la categoría distintos del actual
- **AND** excluye borradores, archivados y el producto actual
