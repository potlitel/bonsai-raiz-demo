# product-detail Specification

## Purpose

Definir la ficha de detalle de un bonsái: galería, información completa, cuidados, stock, acciones de compra/favorito, productos relacionados y manejo de slug inexistente.

## Requirements

### Requirement: Ficha de producto completa

La ruta `/producto/:slug` SHALL cargar el producto por `slug` desde `products` y mostrar galería de imágenes, nombre, badges, categoría, precio en USD, precio de comparación si existe, ficha técnica (especie, edad en años, altura en cm, maceta, dificultad), descripción y sección de cuidados. El markup SHALL reutilizar las clases y estilos de detalle del template y verse sin scroll horizontal en 360/768/1440.

#### Scenario: Producto existente

- **WHEN** el visitante navega a `/producto/<slug-del-seed>`
- **THEN** se muestran su galería, nombre, precio formateado, ficha técnica y cuidados
- **AND** el título del documento se actualiza al nombre del producto

#### Scenario: Producto agotado

- **WHEN** el producto tiene `stock: 0`
- **THEN** se muestra el estado “Agotado” en lugar del stock disponible

#### Scenario: Cambio de producto por URL

- **WHEN** el visitante pasa de `/producto/ficus-retusa` a `/producto/olmo-chino` usando un enlace relacionado
- **THEN** la ficha se actualiza con los datos del nuevo producto y la galería vuelve a su primera imagen
- **AND** el título del documento se actualiza al nombre del nuevo producto

### Requirement: Stock y acciones de compra desde el detalle

La ficha SHALL mostrar el indicador de stock (`En stock: N` o `Agotado`), un selector de cantidad nativo con máximo igual al stock, el botón “Agregar al carrito” (deshabilitado si el stock es 0) y el botón de favorito. Al agregar, SHALL validar la cantidad contra el stock y dar feedback mediante toast y contadores del header.

#### Scenario: Producto con stock disponible

- **WHEN** el visitante con un producto de stock 5 selecciona cantidad 2 y pulsa “Agregar al carrito”
- **THEN** el carrito persiste 2 unidades del producto
- **AND** el badge del carrito en el header aumenta en 2
- **AND** se muestra un toast de confirmación

#### Scenario: Cantidad mayor al stock

- **WHEN** el visitante intenta agregar una cantidad mayor al stock disponible (manipulando el input) o el producto está agotado
- **THEN** la operación se rechaza con un mensaje de stock insuficiente o botón deshabilitado según el caso
- **AND** el carrito no cambia

### Requirement: Galería de imágenes

La galería SHALL mostrar la imagen principal del producto y miniaturas (si existen múltiples) que al pulsarse o enfocarse con teclado cambian la imagen principal, manteniendo las proporciones y estilos del template.

#### Scenario: Cambiar imagen principal

- **WHEN** el visitante pulsa la segunda miniatura de un producto con dos imágenes
- **THEN** la imagen principal muestra la segunda imagen
- **AND** la miniatura activa se distingue visualmente
- **AND** el cambio se puede hacer con teclado (Enter/Espacio)

### Requirement: Productos relacionados

La ficha SHALL mostrar hasta 4 productos relacionados de la misma categoría excluyendo el actual, en tarjetas `homeya-box` reutilizables, enlazando a sus respectivos `/producto/:slug`. Si no hay relacionados, la sección SHALL omitirse sin errores.

#### Scenario: Relacionados de la misma categoría

- **WHEN** el visitante abre un producto de la categoría `interior`
- **THEN** la sección de relacionados lista hasta 4 productos `interior` distintos del actual
- **AND** al hacer clic en uno navega a su detalle

### Requirement: Slug inexistente

Si el `slug` solicitado no existe en `products`, la aplicación SHALL mostrar una vista de producto no encontrado estilizada con el tema, un mensaje en español y un enlace a `/catalogo`, con estado HTTP lógico de vista no encontrada dentro de la SPA.

#### Scenario: URL de producto inválida

- **WHEN** el visitante abre `/producto/no-existe`
- **THEN** la página muestra “Bonsái no encontrado” con el estilo del template
- **AND** ofrece un enlace a `/catalogo`
- **AND** no aparecen errores no controlados en consola

### Requirement: Acciones de compra desde el detalle

El detalle SHALL permitir agregar al carrito la cantidad seleccionada (validando stock) y alternar favorito. El feedback SHALL ser visible mediante toast y actualización de los contadores del header.

#### Scenario: Agregar dos unidades

- **WHEN** el visitante selecciona cantidad 2 y pulsa “Agregar al carrito”
- **THEN** el carrito persiste 2 unidades del producto
- **AND** el badge del carrito en el header aumenta en 2
- **AND** se muestra un toast de confirmación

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
