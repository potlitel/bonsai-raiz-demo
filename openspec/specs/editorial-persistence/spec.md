# editorial-persistence Specification

## Purpose

Definir la evolución del almacenamiento local a la versión 2 con campos editoriales, la migración no destructiva de bases y respaldos v1, y la coherencia de los datos entre administración, tienda y respaldos JSON.

## Requirements

### Requirement: Esquema IndexedDB versión 2 con migración no destructiva

La base local `bonsai-store` SHALL abrirse en versión 2. Al actualizar una base v1, la migración SHALL ejecutarse de forma atómica y añadir a cada producto existente `status: 'publicado'` y `updatedAt` derivado de `createdAt` (o de la fecha actual si faltara), y a cada artículo existente `status: 'publicado'`, `createdAt` derivado de `publishedAt`, `updatedAt` y `publishedAt` conservado. La migración SHALL crear índices por `status` en productos y artículos sin alterar otros stores.

#### Scenario: Actualizar base v1 con seed

- **WHEN** un navegador con una base v1 sembrada abre la nueva aplicación
- **THEN** los 30 productos y 3 artículos existentes quedan en estado `publicado` con fechas editoriales válidas
- **AND** conservan todos sus campos anteriores, identificadores, slugs e imágenes

#### Scenario: Conservar datos no editoriales

- **WHEN** la base v1 contiene usuarios, pedidos, carrito, favoritos, reseñas, cupones, leads y `meta.content`
- **THEN** después de migrar todos esos registros permanecen intactos
- **AND** los pedidos históricos conservan sus snapshots y totales

#### Scenario: Migración atómica e idempotente

- **WHEN** la apertura de la base se interrumpe durante la actualización o se vuelve a abrir una base ya migrada
- **THEN** una actualización fallida no deja la base parcialmente migrada
- **AND** reabrir la base v2 no duplica ni sobrescribe valores editoriales existentes

### Requirement: Índices y consultas por estado editorial

La versión 2 SHALL mantener los stores e índices existentes y añadir índices `status` en `products` y `articles`. Las consultas públicas SHALL filtrar por estado `publicado`, mientras que las consultas administrativas SHALL poder recuperar todos los estados.

#### Scenario: Índices disponibles tras migrar

- **WHEN** se inspecciona la base v2 después de abrirla
- **THEN** `products` y `articles` tienen un índice `status`
- **AND** los índices únicos de `slug`, `email` y demás índices previos siguen existiendo

#### Scenario: Separación de lecturas públicas y administrativas

- **WHEN** existen productos en borrador, publicados y archivados y guías en borrador y publicadas
- **THEN** las lecturas públicas devuelven solo los publicados
- **AND** la administración recupera todos los registros con su estado

### Requirement: Seed y restablecimiento en formato v2

Los datos semilla y la acción de restablecer seed SHALL incluir los campos editoriales: productos con `status: 'publicado'`, `createdAt` y `updatedAt`, y artículos con `status: 'publicado'`, `createdAt`, `publishedAt` y `updatedAt`. Restablecer seed SHALL conservar usuarios, pedidos, `orderCounter`, leads y sesión, y limpiar referencias huérfanas de carrito y favoritos.

#### Scenario: Instalación nueva

- **WHEN** se abre la aplicación por primera vez sin base previa
- **THEN** se crean los 30 productos y 3 artículos con estado `publicado` y fechas editoriales
- **AND** la tienda y `/guias` muestran el catálogo y las guías del seed

#### Scenario: Restablecer seed tras ediciones

- **WHEN** el admin restablece el seed después de crear productos, archivar guías o cambiar contenido
- **THEN** productos, categorías, artículos, reseñas, cupones y contenido vuelven a los valores semilla v2
- **AND** usuarios, pedidos, `orderCounter`, leads y sesión se conservan

### Requirement: Exportación de respaldo JSON v2

La exportación SHALL generar un archivo JSON con `app: 'bonsai-demo'`, `schemaVersion: 2`, `exportedAt` y los 11 stores (`products`, `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles`, `coupons`, `leads`, `meta`). SHALL incluir los campos editoriales y excluir siempre `meta.session`; las imágenes SHALL ser solo referencias de ruta o URL.

#### Scenario: Exportar datos con contenido editorial

- **WHEN** el admin exporta el respaldo después de crear un borrador y editar contenido
- **THEN** el JSON declara `schemaVersion: 2` e incluye los 11 stores
- **AND** el borrador figura con estado `borrador` y las fechas editoriales, y `meta.session` no aparece

#### Scenario: Exportación sin sesión ni binarios

- **WHEN** el admin está autenticado y exporta el respaldo
- **THEN** el archivo no contiene la clave `meta.session`
- **AND** ningún registro contiene imágenes en base64 ni URLs `blob:`

### Requirement: Validación estricta de respaldos v2

La importación SHALL validar antes de escribir que el archivo tiene `app: 'bonsai-demo'`, `schemaVersion` soportada, todos los stores como arreglos, claves primarias presentes y únicas, slugs únicos, categorías referenciadas existentes, estados editoriales y fechas válidos, cupones porcentuales con valor entero 1–100 y booleanos correctos. Cualquier error SHALL mostrarse en español sin modificar la base.

#### Scenario: Respaldo v2 válido

- **WHEN** el admin importa un respaldo v2 generado por la aplicación
- **THEN** se reemplazan los datos de los 11 stores y se conserva la sesión actual
- **AND** la UI refresca productos, guías, contenido, cupones y pedidos con los datos importados

#### Scenario: Producto con estado inválido

- **WHEN** el archivo contiene un producto con `status: 'extraviado'` o sin `updatedAt`
- **THEN** la validación falla con un mensaje en español que identifica el registro inválido
- **AND** la base actual no sufre ningún cambio

#### Scenario: Categoría inexistente o slug duplicado

- **WHEN** un producto referencia una categoría ausente o dos productos comparten slug
- **THEN** la importación se rechaza antes de escribir con un error en español
- **AND** los datos existentes permanecen intactos

#### Scenario: Versión desconocida

- **WHEN** el archivo declara `schemaVersion: 3` o un valor no numérico
- **THEN** se rechaza con un mensaje de versión incompatible
- **AND** no se escribe ningún store

### Requirement: Compatibilidad de importación con respaldos v1

Un respaldo con `schemaVersion: 1` SHALL aceptarse y normalizarse en memoria a v2 antes de importarlo, aplicando los mismos valores por defecto que la migración de base: productos y artículos pasan a `publicado` con fechas editoriales derivadas. Los respaldos v1 SHALL seguir excluyendo y conservando la sesión actual como en v2.

#### Scenario: Importar respaldo v1

- **WHEN** el admin importa un respaldo válido de `schemaVersion: 1` con productos y artículos sin campos editoriales
- **THEN** los productos y artículos importados quedan en `publicado` con `updatedAt`, `createdAt` y `publishedAt` válidos
- **AND** la tienda pública muestra los productos y guías importados

#### Scenario: Reexportar tras importar v1

- **WHEN** el admin exporta un respaldo después de importar uno v1
- **THEN** el nuevo archivo declara `schemaVersion: 2` y contiene los campos editoriales migrados
- **AND** el respaldo v1 original no se modifica

#### Scenario: Importación inválida no altera la base

- **WHEN** un respaldo v1 está incompleto, tiene un registro corrupto o falla una escritura durante la importación
- **THEN** la transacción se revierte por completo y se muestra el error en español
- **AND** los datos y la sesión existentes quedan como estaban

### Requirement: Coherencia entre administración y superficies públicas

Toda operación administrativa persistida sobre productos, categorías, guías, contenido o cupones SHALL actualizar el estado consumido por la aplicación de modo que las superficies públicas y `/cuenta` reflejen el cambio sin recargar; tras recargar, la UI SHALL seguir coincidiendo con IndexedDB. Las vistas públicas SHALL aplicar siempre los filtros de publicación.

#### Scenario: Publicar un producto y navegar a la tienda

- **WHEN** el admin publica un producto y navega a `/catalogo` sin recargar
- **THEN** el producto aparece en la grilla y en la búsqueda
- **AND** el detalle `/producto/:slug` muestra sus datos

#### Scenario: Editar contenido y visitar la Home

- **WHEN** el admin guarda un cambio en `contact` y navega a `/` y a `/cuenta` sin recargar
- **THEN** el Footer y la tarjeta de asesoría muestran el contacto actualizado
- **AND** tras recargar ambas superficies mantienen el valor guardado

#### Scenario: Importar respaldo y refrescar superficies

- **WHEN** el admin importa un respaldo v2 válido
- **THEN** el catálogo, la Home, `/guias`, `/cuenta` y los KPIs del invernadero muestran los datos importados
- **AND** no es necesario recargar la página para verlos
