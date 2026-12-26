# guide-publishing Specification

## Purpose

Definir la gestión editorial de guías de cuidado desde El invernadero, con editor de bloques, borradores y publicación, así como su consumo real en `/guias`, `/guias/:slug`, Home y `/cuenta`.

## Requirements

### Requirement: Listado administrativo y CRUD de guías

La sección Guías de `/admin` SHALL listar todas las guías con título, categoría, autor, estado (`borrador` o `publicado`), fecha de actualización y acciones de editar, previsualizar, publicar o despublicar y eliminar. Eliminar SHALL pedir confirmación y retirar la guía de la tienda pública sin afectar otros contenidos; las guías nuevas SHALL crearse en estado `borrador`.

#### Scenario: Listado con seed

- **WHEN** el admin abre la sección Guías con la base recién sembrada
- **THEN** ve las 3 guías del seed con estado “Publicado” y sus acciones
- **AND** cada fila muestra título, categoría, autor y fecha de actualización

#### Scenario: Crear una guía nueva

- **WHEN** el admin pulsa “Nueva guía”
- **THEN** se abre el editor de una guía en estado `borrador`
- **AND** al guardar con título y slug válidos aparece en la lista administrativa pero no en `/guias`

#### Scenario: Eliminar una guía

- **WHEN** el admin confirma la eliminación de una guía publicada
- **THEN** la guía desaparece de la base y de `/guias`, `/guias/:slug`, Home y `/cuenta`
- **AND** el resto de guías y el contenido del sitio permanecen intactos

### Requirement: Editor de bloques de contenido

El editor de guías SHALL permitir construir el cuerpo con bloques ordenados de tipo `paragraph` (texto), `heading` (texto) y `list` (lista de ítems), añadir y quitar bloques e ítems, y reordenarlos hacia arriba o abajo. El orden y el contenido de los bloques SHALL persistirse en el campo `body` de la guía y renderizarse como texto literal, sin interpretar HTML.

#### Scenario: Componer una guía con los tres bloques

- **WHEN** el admin añade un párrafo, un encabezado y una lista con dos ítems, los ordena y guarda
- **THEN** la guía persiste con `body` en ese orden y tipos
- **AND** la vista pública muestra un párrafo, un encabezado y una lista con los dos ítems

#### Scenario: Quitar y reordenar bloques

- **WHEN** el admin elimina un bloque o mueve otro hacia arriba
- **THEN** el editor y la vista previa reflejan el nuevo orden antes de guardar
- **AND** al guardar, `body` contiene únicamente los bloques en el orden final

#### Scenario: Texto con HTML

- **WHEN** un bloque contiene texto como `<script>alert(1)</script>` o etiquetas HTML
- **THEN** la vista pública muestra los caracteres como texto literal
- **AND** no se ejecuta ni inyecta HTML en el documento

### Requirement: Validación editorial y slug único

Guardar un borrador SHALL exigir título no vacío y slug único con formato `^[a-z0-9-]+$`. Publicar SHALL exigir además extracto, imagen, categoría, autor, tiempo de lectura no vacíos y al menos un bloque válido, con textos e ítems no vacíos. Los errores SHALL mostrarse en español sin publicar ni persistir datos inválidos.

#### Scenario: Guardar borrador incompleto

- **WHEN** el admin guarda como borrador una guía con título y slug válidos pero sin extracto ni bloques
- **THEN** la guía se persiste en estado `borrador`
- **AND** no aparece en ninguna vista pública

#### Scenario: Intentar publicar una guía incompleta

- **WHEN** el admin intenta publicar una guía sin imagen, autor o bloques
- **THEN** se muestran los errores de los campos faltantes
- **AND** la guía permanece en `borrador` y la tienda pública no cambia

#### Scenario: Slug duplicado

- **WHEN** el admin intenta guardar una guía con un slug usado por otra guía
- **THEN** el editor muestra un error indicando que el slug está en uso
- **AND** no se crea ni modifica ninguna guía

#### Scenario: Bloque vacío

- **WHEN** el admin intenta publicar con un párrafo vacío o una lista sin ítems
- **THEN** la publicación se rechaza señalando el bloque inválido
- **AND** la guía conserva su estado anterior

### Requirement: Ciclo de publicación de guías

Las guías SHALL permitir guardar borradores, publicar y volver a borrador. Al publicar por primera vez SHALL asignarse `publishedAt` con la fecha y hora actuales y conservarse en republicaciones; al pasar a borrador la guía SHALL dejar de mostrarse públicamente conservando su contenido.

#### Scenario: Publicar una guía

- **WHEN** el admin publica una guía completa que estaba en borrador
- **THEN** su estado pasa a `publicado`, `publishedAt` queda informado y `updatedAt` se actualiza
- **AND** la guía aparece en `/guias` y su detalle en `/guias/:slug`

#### Scenario: Despublicar una guía

- **WHEN** el admin pasa a borrador una guía publicada
- **THEN** deja de listarse y su detalle público muestra “Guía no encontrada”
- **AND** el contenido se conserva en el editor para volver a publicarla

#### Scenario: Republicar conserva la fecha

- **WHEN** el admin republica una guía que ya tuvo `publishedAt`
- **THEN** la guía vuelve a ser visible con su `publishedAt` original
- **AND** `updatedAt` refleja la fecha de la nueva edición

### Requirement: Vista previa administrativa de guías

El editor SHALL ofrecer una vista previa de la guía con los cambios sin guardar usando la misma presentación del detalle público, identificada visiblemente como vista previa. La vista previa SHALL funcionar para borradores sin exponerlos en `/guias/:slug`.

#### Scenario: Previsualizar cambios sin guardar

- **WHEN** el admin modifica el título o añade un bloque y abre la vista previa sin guardar
- **THEN** la vista previa muestra el título y los bloques modificados
- **AND** la guía persistida y la vista pública conservan el contenido anterior

#### Scenario: Vista previa de un borrador

- **WHEN** el admin previsualiza una guía en borrador
- **THEN** la ve con su imagen, metadatos y bloques en el contenedor de vista previa
- **AND** abrir `/guias/:slug` en la tienda pública muestra “Guía no encontrada”

### Requirement: Listado público de guías publicadas

La ruta `/guias` SHALL dejar de ser un placeholder y mostrar las guías en estado `publicado` con imagen, título, extracto, categoría, autor, tiempo de lectura y fecha de publicación. SHALL ordenarlas con las destacadas primero y luego por `publishedAt` descendente, marcar visualmente las destacadas y mostrar un estado vacío en español cuando no exista ninguna publicada.

#### Scenario: Listado con guías del seed

- **WHEN** el visitante abre `/guias` con el seed
- **THEN** ve las 3 guías publicadas con sus metadatos y enlaces a `/guias/:slug`
- **AND** las guías con `featured: 1` aparecen primero y llevan una marca visible de destacada

#### Scenario: Guías en borrador ocultas

- **WHEN** existe una guía en borrador además de guías publicadas
- **THEN** `/guias` muestra solo las publicadas
- **AND** la guía en borrador no aparece ni enlaza en el listado

#### Scenario: Sin guías publicadas

- **WHEN** todas las guías están en borrador o no existe ninguna
- **THEN** `/guias` muestra un estado vacío en español con enlace a Home o catálogo
- **AND** no se produce ningún error en consola

### Requirement: Detalle público de guía

La ruta `/guias/:slug` SHALL resolver únicamente guías `publicado` y mostrar título, imagen, extracto, categoría, autor, tiempo de lectura, fecha de publicación y cuerpo renderizado según sus bloques, más hasta 3 guías relacionadas publicadas de la misma categoría. Una guía en borrador o un slug inexistente SHALL mostrar “Guía no encontrada” con enlace a `/guias`.

#### Scenario: Abrir una guía publicada

- **WHEN** el visitante abre `/guias/:slug` de una guía publicada
- **THEN** se muestran todos sus metadatos y bloques en orden
- **AND** el título del documento se actualiza al título de la guía

#### Scenario: Guía en borrador o slug inexistente

- **WHEN** el visitante abre el slug de una guía en borrador o un slug inexistente
- **THEN** se muestra “Guía no encontrada” con un enlace a `/guias`
- **AND** no se expone el contenido del borrador ni hay errores no controlados

#### Scenario: Guías relacionadas

- **WHEN** el visitante abre una guía publicada cuya categoría tiene otras guías publicadas
- **THEN** se muestran hasta 3 guías relacionadas publicadas de la misma categoría excluyendo la actual
- **AND** los borradores y la guía actual no aparecen entre las relacionadas

### Requirement: Guías publicadas en Home y cuenta

Home y `/cuenta` SHALL mostrar únicamente guías en estado `publicado`, con enlaces a `/guias/:slug`. Si no hay guías publicadas, SHALL omitir la sección o mostrar su estado vacío sin enlaces rotos ni errores.

#### Scenario: Home y cuenta con guías publicadas

- **WHEN** existen guías publicadas
- **THEN** Home muestra hasta 3 guías publicadas y `/cuenta` muestra hasta 3 guías publicadas
- **AND** sus enlaces llevan a `/guias/:slug` de guías visibles públicamente

#### Scenario: Guía despublicada desaparece de Home y cuenta

- **WHEN** el admin pasa a borrador una guía que aparecía en Home y `/cuenta`
- **THEN** la guía deja de listarse en ambas superficies
- **AND** se muestra la siguiente guía publicada disponible o el estado vacío correspondiente
