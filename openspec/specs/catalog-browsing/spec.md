# catalog-browsing Specification

## Purpose

Definir el catálogo de bonsáis navegable con filtros combinables y ordenamiento sincronizados con la URL, alimentado desde IndexedDB y con estados vacío/carga/error estilizados con el tema.

## Requirements

### Requirement: Grilla de catálogo con tarjetas del template

La ruta `/catalogo` SHALL mostrar los productos del store `products` en una grilla responsive de tarjetas `homeya-box`, con imagen, badges, categoría, nombre, especie/edad, altura, dificultad, cultivador y precio formateado en USD. Cada tarjeta SHALL enlazar a `/producto/:slug`.

#### Scenario: Catálogo con seed completo

- **WHEN** el visitante abre `/catalogo` con la base sembrada
- **THEN** ve todos los productos del seed en tarjetas con las clases del template
- **AND** cada tarjeta muestra el precio formateado con `Intl.NumberFormat('es', { style: 'currency', currency: 'USD' })`

#### Scenario: Producto sin stock

- **WHEN** un producto tiene `stock: 0`
- **THEN** su tarjeta muestra un indicador visible de “Agotado” con el estilo de `flag-tag` del template
- **AND** la acción de compra rápida queda deshabilitada

### Requirement: Filtros combinables sincronizados con la URL

El catálogo SHALL ofrecer filtros por categoría (múltiple o única según diseño), rango de precio mínimo/máximo con inputs range o numéricos nativos, dificultad (`principiante`, `intermedio`, `avanzado`), disponibilidad (`en-stock`) y búsqueda por texto (`q`). Los filtros SHALL reflejarse en los query params (`category`, `min`, `max`, `difficulty`, `stock`, `q`) y al abrir una URL con esos parámetros la UI SHALL inicializarse con ellos y mostrar los resultados correspondientes.

#### Scenario: Filtrar por categoría y precio

- **WHEN** el visitante selecciona la categoría `interior` y un rango de precio de 50 a 300 USD
- **THEN** la URL contiene `category=interior`, `min=...` y `max=...`
- **AND** la grilla muestra solo productos de esa categoría cuyo `priceCents` está dentro del rango

#### Scenario: Compartir URL filtrada

- **WHEN** se abre directamente `/catalogo?category=shohin&difficulty=intermedio&q=ficus`
- **THEN** los controles de filtro aparecen en el estado correspondiente
- **AND** la grilla muestra solo los productos que cumplen todos los criterios

#### Scenario: Limpiar filtros

- **WHEN** el visitante pulsa “Limpiar filtros”
- **THEN** los query params de filtro desaparecen de la URL y se muestra el catálogo completo
- **AND** el orden seleccionado se conserva o vuelve al valor por defecto documentado

### Requirement: Ordenamiento de resultados

El catálogo SHALL permitir ordenar por `relevancia` (destacados primero, orden por defecto), `precio-asc`, `precio-desc` y `novedades` (por `createdAt` descendente), reflejando el orden en el query param `sort`.

#### Scenario: Orden por precio ascendente

- **WHEN** el visitante elige ordenar por precio ascendente
- **THEN** la URL incluye `sort=precio-asc`
- **AND** las tarjetas aparecen de menor a mayor `priceCents`

#### Scenario: Persistencia del orden al recargar

- **WHEN** el visitante recarga una URL con `sort=precio-desc`
- **THEN** el select muestra la opción seleccionada y la grilla mantiene el orden descendente

### Requirement: Estado vacío y reinicio

Cuando ningún producto cumple los filtros activos, el catálogo SHALL mostrar un estado vacío estilizado con el tema, un mensaje en español y un botón para limpiar filtros, sin errores en consola ni grilla rota.

#### Scenario: Filtro sin coincidencias

- **WHEN** el visitante filtra por `category=bosque` y un precio máximo de 1 USD
- **THEN** se muestra el mensaje de “No encontramos bonsáis con esos filtros”
- **AND** el botón de limpiar filtros restaura el catálogo completo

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
