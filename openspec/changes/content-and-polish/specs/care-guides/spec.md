# Spec Delta

## Purpose

Definir las guías de cuidado de bonsáis como contenido editorial local: listado, detalle, artículos relacionados y manejo de guías inexistentes.

## ADDED Requirements

### Requirement: Listado de guías de cuidado

La ruta `/guias` SHALL listar los artículos del store `articles` (título, extracto, imagen, fecha de publicación formateada en español y categoría) en tarjetas con los estilos del template (`flat-blog-item`), enlazando cada una a `/guias/:slug`. El seed SHALL incluir al menos 3 guías completas en español con imágenes propias.

#### Scenario: Listado con seed

- **WHEN** el visitante abre `/guias`
- **THEN** ve las 3 guías del seed con título, extracto, imagen y fecha en español
- **AND** cada tarjeta enlaza a su `/guias/<slug>`

#### Scenario: Sin artículos

- **WHEN** el store `articles` está vacío
- **THEN** `/guias` muestra un estado vacío estilizado en español con un enlace a `/catalogo`

### Requirement: Detalle de guía

La ruta `/guias/:slug` SHALL mostrar título, imagen de portada, fecha, categoría, contenido completo y una sección de artículos relacionados (otros artículos publicados) y productos recomendados. El contenido SHALL renderizarse de forma segura sin inyectar HTML no sanitizado.

#### Scenario: Abrir una guía

- **WHEN** el visitante hace clic en una guía del listado o de la Home
- **THEN** se abre `/guias/<slug>` con el contenido completo y la fecha formateada
- **AND** los artículos relacionados navegan a sus propios slugs

#### Scenario: Guía inexistente

- **WHEN** el visitante abre `/guias/slug-inexistente`
- **THEN** se muestra una vista de guía no encontrada estilizada en español con enlace a `/guias`
- **AND** no hay errores no controlados en consola

### Requirement: Contenido persistido y versionado

Las guías SHALL almacenarse en `articles` con índices `slug` único y `publishedAt`, cargarse mediante repositorio y actualizarse al cambiar `SEED_VERSION` sin duplicar registros. Las guías no publicadas o sin `publishedAt` SHALL excluirse del listado público.

#### Scenario: Cambio de seed de guías

- **WHEN** se incrementa la versión de seed con un artículo nuevo y se recarga la app
- **THEN** el artículo nuevo aparece en `/guias` sin duplicar los existentes
- **AND** un artículo con `publishedAt` nulo no aparece en el listado público
