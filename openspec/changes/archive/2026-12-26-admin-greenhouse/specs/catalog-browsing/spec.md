# Spec Delta

## ADDED Requirements

### Requirement: Catálogo y búsqueda limitados a productos publicados

La grilla de `/catalogo`, la búsqueda pública, los filtros, el ordenamiento, los productos relacionados y las tarjetas de la Home SHALL incluir únicamente productos con `status: 'publicado'`. Los productos en `borrador` o `archivado` SHALL NOT aparecer, contarse ni ocupar espacios vacíos en las superficies públicas, aunque existan en el store `products`.

#### Scenario: Seed completo visible

- **WHEN** el visitante abre `/catalogo` con el seed recién cargado
- **THEN** los 30 productos del seed están publicados y son visibles
- **AND** el filtrado y ordenamiento existentes operan sobre ese conjunto

#### Scenario: Producto en borrador oculto

- **WHEN** el admin pasa un producto de `publicado` a `borrador`
- **THEN** el producto desaparece de `/catalogo`, de la búsqueda y de las tarjetas de la Home
- **AND** los contadores y resultados de filtros se recalculan sin incluir ese producto

#### Scenario: Producto archivado oculto

- **WHEN** un producto está en estado `archivado`
- **THEN** no aparece en `/catalogo` ni en la búsqueda pública aunque su nombre coincida con `q`
- **AND** al buscar solo ese nombre se muestra el estado vacío del catálogo

#### Scenario: Filtros y orden solo con publicados

- **WHEN** existen productos publicados y borradores en la misma categoría y rango de precio
- **THEN** los filtros de categoría, precio, dificultad y disponibilidad devuelven solo publicados
- **AND** el orden `relevancia`, `precio-asc`, `precio-desc` y `novedades` se aplica únicamente a los publicados
