# Spec Delta

## Purpose

Definir la capa de persistencia local del demo de bonsáis: una base IndexedDB versionada, sembrada de forma idempotente y consumida por la UI únicamente a través de repositorios, para que la tienda funcione sin backend y sobreviva recargas.

## ADDED Requirements

### Requirement: Esquema IndexedDB versionado

La aplicación SHALL abrir una base IndexedDB llamada `bonsai-store` en versión `1` al iniciar y SHALL crear, en `onupgradeneeded`, los object stores `products`, `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles`, `coupons`, `leads` y `meta`, con los `keyPath` e índices definidos en el diseño. Las actualizaciones futuras de esquema SHALL gestionarse en `onupgradeneeded` sin eliminar registros existentes.

#### Scenario: Primera apertura de la base

- **WHEN** la aplicación se inicia en un navegador sin la base `bonsai-store`
- **THEN** se crea la base en versión `1` con los once object stores
- **AND** `products` tiene los índices `slug` (único), `categoryId`, `priceCents`, `difficulty` y `featured`
- **AND** `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles` y `coupons` tienen los índices declarados en `design.md`

#### Scenario: Apertura de una base ya existente

- **WHEN** la aplicación se inicia en un navegador que ya tiene `bonsai-store` en versión `1` con registros
- **THEN** la base se abre sin ejecutar migraciones destructivas
- **AND** los registros existentes se conservan intactos

### Requirement: Seed inicial idempotente y versionado

Al iniciar, la aplicación SHALL comprobar `meta.seedVersion`; si no existe o difiere de la versión de seed compilada, SHALL escribir en una única transacción `readwrite` los productos, categorías, settings y el nuevo `meta.seedVersion` definidos en `src/seed/`. Si la versión coincide, SHALL NOT volver a escribir ni duplicar registros.

#### Scenario: Primer arranque con base vacía

- **WHEN** la aplicación se abre por primera vez
- **THEN** `products` contiene los 30 bonsáis del seed (6 por cada una de las 5 categorías)
- **AND** `categories` contiene las 5 categorías del seed
- **AND** `meta` contiene `seedVersion` con la versión actual, `orderCounter` en `0` y `settings` con el nombre "Bonsái & Raíz", idioma `es` y moneda `USD`

#### Scenario: Recarga con el mismo seed

- **WHEN** la aplicación se recarga sin cambiar la versión del seed
- **THEN** la cantidad de registros en `products` y `categories` es la misma que tras el primer arranque
- **AND** no se crean duplicados ni se sobrescriben cambios hechos por el usuario

#### Scenario: Cambio de versión de seed

- **WHEN** la constante de versión de seed aumenta y la aplicación se inicia
- **THEN** los registros del seed se reinsertan o actualizan por su `id`
- **AND** los registros creados por el usuario que no pertenecen al seed se conservan

### Requirement: Acceso a datos a través de repositorios

La UI SHALL leer los productos, categorías y settings exclusivamente mediante repositorios de la capa de datos; los componentes SHALL NOT importar el JSON de seed directamente ni contener datos de productos embebidos.

#### Scenario: La Home muestra los productos persistidos

- **WHEN** se inspecciona la lista de productos de la Home
- **THEN** los nombres, precios e imágenes mostrados coinciden con los registros del store `products` en `bonsai-store`
- **AND** editar un registro en `products` desde las herramientas del navegador y recargar refleja el cambio en la lista

### Requirement: Tolerancia a IndexedDB no disponible

Si `indexedDB` no existe, la apertura falla o el almacenamiento está bloqueado, la aplicación SHALL NOT romperse ni quedar en carga infinita; SHALL mostrar un aviso visible en español indicando que el demo requiere almacenamiento local disponible.

#### Scenario: IndexedDB bloqueado

- **WHEN** la aplicación se abre en un contexto donde `indexedDB` no está disponible o la apertura es rechazada
- **THEN** la interfaz muestra un aviso en español sobre IndexedDB no disponible
- **AND** no aparece una pantalla en blanco ni un spinner permanente
- **AND** la consola no muestra errores no controlados por la aplicación

### Requirement: Precios en centavos enteros

Los precios de productos SHALL almacenarse en `priceCents` como enteros en centavos de USD; los componentes SHALL formatearlos para mostrar con `Intl.NumberFormat` en español y moneda USD.

#### Scenario: Precio del seed

- **WHEN** un producto del seed tiene `priceCents: 18500`
- **THEN** el registro en `products.priceCents` es el número entero `18500`
- **AND** la tarjeta lo muestra formateado como `185,00 US$` o el formato equivalente de `Intl.NumberFormat('es', { style: 'currency', currency: 'USD' })`

#### Scenario: Precio con centavos

- **WHEN** un producto tiene `priceCents: 18550`
- **THEN** la UI muestra el valor con sus centavos sin redondearlo a dólares enteros
