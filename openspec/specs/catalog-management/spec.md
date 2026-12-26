# catalog-management Specification

## Purpose

Definir la administración del catálogo desde El invernadero: ciclo editorial completo de productos, búsqueda y filtros, edición rápida de stock, duplicado, vista previa y gestión segura de categorías sin productos huérfanos.

## Requirements

### Requirement: Listado administrativo de productos con búsqueda y filtros

La sección Productos de `/admin` SHALL listar todos los productos (borrador, publicado y archivado) con imagen, nombre, categoría, precio, stock, estado y acciones. SHALL ofrecer búsqueda por nombre, slug o especie y filtros combinables por estado, categoría y stock (bajo o agotado), con contador de resultados y acción para limpiar filtros, sin recargar la página.

#### Scenario: Listado completo con seed

- **WHEN** el admin abre la sección Productos con la base recién sembrada
- **THEN** la tabla muestra los 30 productos con estado “Publicado”
- **AND** cada fila muestra categoría, precio formateado, stock y acciones disponibles

#### Scenario: Búsqueda y filtros combinados

- **WHEN** el admin escribe “ficus” y filtra por estado `borrador` y categoría `Interior`
- **THEN** solo aparecen los productos de Interior cuyo nombre, slug o especie contiene “ficus” y están en borrador
- **AND** el contador de resultados coincide con las filas visibles

#### Scenario: Filtros sin resultados

- **WHEN** la combinación de búsqueda y filtros no coincide con ningún producto
- **THEN** se muestra un estado vacío en español con la acción “Limpiar filtros”
- **AND** al pulsarla se muestran de nuevo todos los productos sin recargar la página

### Requirement: Alta y edición de producto con validación

Crear o editar un producto SHALL validar nombre obligatorio, slug único con formato `^[a-z0-9-]+$`, categoría existente, precio entero ≥ 0, precio comparado opcional entero ≥ 0, stock entero ≥ 0, dificultad válida, al menos una imagen no vacía y estado válido. Un producto nuevo SHALL guardarse como `borrador`; los errores SHALL mostrarse en español sin persistir cambios.

#### Scenario: Crear producto válido

- **WHEN** el admin completa el formulario de nuevo producto con datos válidos y guarda
- **THEN** el producto se persiste con estado `borrador`, `createdAt` y `updatedAt`
- **AND** aparece en la tabla administrativa pero no en `/catalogo`, Home ni búsqueda pública

#### Scenario: Slug duplicado

- **WHEN** el admin intenta guardar un producto con un slug usado por otro producto
- **THEN** el formulario muestra un error indicando que el slug está en uso
- **AND** no se crea ni modifica ningún registro

#### Scenario: Valores inválidos

- **WHEN** el admin envía precio negativo, stock decimal, dificultad desconocida o sin imágenes
- **THEN** cada campo inválido muestra su error en español y el editor permanece abierto
- **AND** la base de datos no cambia

#### Scenario: Editar un producto publicado

- **WHEN** el admin edita el nombre o precio de un producto `publicado` y guarda
- **THEN** el producto conserva el estado `publicado`, actualiza `updatedAt` y el cambio se refleja en la tienda

### Requirement: Ciclo editorial completo de productos

Los productos SHALL permitir todas las transiciones entre `borrador`, `publicado` y `archivado`: publicar desde borrador o archivado, pasar a borrador desde publicado o archivado, y archivar desde borrador o publicado. Cada transición SHALL persistir el nuevo estado y actualizar `updatedAt`; la interfaz SHALL ofrecer solo acciones válidas para el estado actual.

#### Scenario: Publicar un borrador

- **WHEN** el admin publica un producto en estado `borrador`
- **THEN** su estado pasa a `publicado` y `updatedAt` cambia
- **AND** el producto aparece en `/catalogo`, Home, búsqueda y `/producto/:slug`

#### Scenario: Despublicar un producto

- **WHEN** el admin pasa a `borrador` un producto `publicado`
- **THEN** deja de ser visible y comprable en la tienda pública
- **AND** los pedidos existentes que lo incluyen conservan su snapshot sin cambios

#### Scenario: Archivar y restaurar

- **WHEN** el admin archiva un producto `publicado` y después lo devuelve a `borrador` y lo publica
- **THEN** cada transición persiste el estado correspondiente al recargar `/admin`
- **AND** mientras está archivado no aparece en la tienda pública

#### Scenario: Todas las transiciones disponibles

- **WHEN** el admin revisa las acciones de un producto en cada uno de los tres estados
- **THEN** cada una de las seis transiciones directas entre estados puede ejecutarse desde la interfaz
- **AND** cualquier intento de estado inválido se rechaza sin modificar el registro

### Requirement: Duplicar producto

La acción Duplicar SHALL crear una copia en estado `borrador` con nuevo identificador, `createdAt` y `updatedAt`, nombre que indique copia, slug único derivado del original con sufijo numérico si hace falta y el resto de campos copiados. SHALL abrir el editor de la copia sin modificar el producto original.

#### Scenario: Duplicar un producto

- **WHEN** el admin pulsa Duplicar en un producto existente
- **THEN** se crea un nuevo producto `borrador` con los mismos datos salvo identificador, fechas, nombre y slug únicos
- **AND** se abre el editor de la copia y el original permanece intacto

#### Scenario: Duplicados sucesivos

- **WHEN** el admin duplica dos veces el mismo producto
- **THEN** cada copia recibe un slug único y distinto del original y de la otra copia
- **AND** no se produce ningún error de índice único en la base

### Requirement: Edición rápida de stock en la tabla

La tabla de Productos SHALL permitir editar el `stock` en línea con un control numérico entero ≥ 0. Al confirmar, el cambio SHALL persistirse en IndexedDB, actualizar los KPIs y la disponibilidad pública; un valor inválido SHALL rechazarse con error y restaurar el valor previo.

#### Scenario: Cambiar stock a cero

- **WHEN** el admin edita en línea el stock de un producto publicado de 4 a 0 y confirma
- **THEN** el stock se persiste en 0 y la tarjeta pública muestra “Agotado”
- **AND** el KPI de stock bajo se recalcula y la compra rápida queda deshabilitada

#### Scenario: Stock inválido

- **WHEN** el admin introduce `-1`, `1.5` o texto en la edición rápida de stock
- **THEN** se muestra un error en español y el campo recupera el stock anterior
- **AND** el registro en IndexedDB no se modifica

#### Scenario: Persistencia del stock

- **WHEN** el admin recarga `/admin` después de un cambio de stock válido
- **THEN** la tabla muestra el nuevo valor persistido

### Requirement: Vista previa administrativa y Ver en tienda

Cada producto SHALL ofrecer una vista previa administrativa de su ficha sin cambiar su estado, y “Ver en tienda” SHALL estar disponible solo para productos `publicado`, navegando a `/producto/:slug`. Los productos en borrador o archivados SHALL poder previsualizarse en un contenedor identificado como vista previa y SHALL seguir fuera de las rutas públicas.

#### Scenario: Vista previa de un borrador

- **WHEN** el admin abre la vista previa de un producto en `borrador`
- **THEN** ve su ficha con los datos actuales y un aviso de vista previa
- **AND** abrir `/producto/:slug` en la tienda pública muestra “Bonsái no encontrado” sin exponer el borrador

#### Scenario: Ver en tienda solo para publicados

- **WHEN** el admin revisa las acciones de un producto en borrador y de uno publicado
- **THEN** “Ver en tienda” no está disponible para el borrador
- **AND** para el publicado abre su ficha en `/producto/:slug`

### Requirement: Eliminación segura y conservación de pedidos

Eliminar un producto SHALL requerir confirmación explícita que advierta que la acción es irreversible, y SHALL limpiar sus referencias en carrito y favoritos sin modificar pedidos históricos. La acción Archivar SHALL ofrecerse como alternativa segura destacada antes de eliminar.

#### Scenario: Eliminar producto con confirmación

- **WHEN** el admin confirma la eliminación de un producto
- **THEN** el producto desaparece de `products` y de la tabla administrativa
- **AND** sus ítems en carrito y favoritos se eliminan sin tocar los pedidos existentes

#### Scenario: Cancelar eliminación

- **WHEN** el admin abre la confirmación de eliminación y cancela
- **THEN** el producto y sus referencias permanecen sin cambios

#### Scenario: Pedido histórico tras eliminar

- **WHEN** un pedido incluía el producto eliminado y el admin o cliente revisa el pedido
- **THEN** el pedido sigue mostrando nombre, imagen, precio y cantidad del snapshot original
- **AND** la operación de eliminación no modifica el pedido

### Requirement: Impacto público de despublicar un producto

Al pasar un producto de `publicado` a `borrador` o `archivado`, SHALL dejar de mostrarse en catálogo, Home, búsqueda, relacionados y `/cuenta`; los ítems del carrito que lo referencian SHALL marcarse “No disponible”, excluirse del subtotal y bloquear el checkout hasta eliminarse. Los favoritos SHALL conservarse en la base pero no listarse ni contarse en la UI pública.

#### Scenario: Carrito con producto despublicado

- **WHEN** el carrito contiene un producto y el admin lo pasa a `borrador`
- **THEN** el ítem aparece como “No disponible”, no suma al subtotal y el checkout queda bloqueado con indicación de quitarlo
- **AND** al quitarlo el subtotal se recalcula y el checkout vuelve a estar disponible si quedan ítems válidos

#### Scenario: Favorito de producto archivado

- **WHEN** un cliente tenía un producto en favoritos y el admin lo archiva
- **THEN** el registro del favorito permanece en IndexedDB
- **AND** el producto no aparece en la lista pública de favoritos ni en su contador

### Requirement: Gestión de categorías con validación

La sección Categorías SHALL listar las categorías ordenadas por `order` y nombre, y permitir crear y editar nombre obligatorio, slug único con formato `^[a-z0-9-]+$`, descripción, imagen y orden entero ≥ 0. Los errores SHALL mostrarse en español sin persistir; los cambios SHALL reflejarse en filtros del catálogo, Home y formularios de producto.

#### Scenario: Crear categoría

- **WHEN** el admin crea una categoría con nombre, slug único, descripción, imagen y orden válidos
- **THEN** la categoría se persiste y aparece en la posición según su `order`
- **AND** está disponible como filtro del catálogo y opción en el formulario de producto

#### Scenario: Slug de categoría duplicado

- **WHEN** el admin intenta guardar una categoría con un slug ya existente en otra categoría
- **THEN** el formulario muestra un error en español indicando que el slug está en uso
- **AND** no se crea ni modifica la categoría

#### Scenario: Editar categoría en uso

- **WHEN** el admin cambia el nombre o imagen de una categoría con productos asignados
- **THEN** el cambio se refleja en las tarjetas, filtros y formularios que usan esa categoría
- **AND** los productos asociados conservan su `categoryId`

### Requirement: Reordenamiento y protección de eliminación de categorías

Reordenar categorías SHALL actualizar su `order` de forma persistente y reflejarse donde se consumen. Eliminar una categoría SHALL estar bloqueado mientras exista cualquier producto, en cualquier estado, que la referencie, indicando cuántos productos dependen de ella y exigiendo reasignarlos antes; sin productos asociados SHALL pedir confirmación.

#### Scenario: Bloqueo al eliminar categoría con productos

- **WHEN** el admin intenta eliminar una categoría que tiene productos asignados, incluidos borradores o archivados
- **THEN** la eliminación se rechaza con un mensaje que indica el número de productos dependientes
- **AND** la categoría y los productos permanecen sin cambios

#### Scenario: Eliminar categoría vacía

- **WHEN** el admin confirma la eliminación de una categoría sin productos asociados
- **THEN** la categoría desaparece de la base y de los filtros
- **AND** no queda ningún producto con una categoría inexistente

#### Scenario: Reordenar categorías

- **WHEN** el admin cambia el orden de dos categorías y recarga la página
- **THEN** el nuevo orden persiste en ambas categorías
- **AND** el orden de los filtros de categoría en el catálogo coincide con el guardado
