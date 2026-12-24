# Spec Delta

## Purpose

Definir el panel de administración local `/admin`: CRUD de productos, gestión de estados de pedidos, restablecimiento del seed y exportación/importación JSON de la base, accesible solo con rol admin.

## ADDED Requirements

### Requirement: CRUD de productos con validación

`/admin` SHALL listar los productos de `products` y permitir crear, editar y eliminar productos mediante formularios nativos estilizados con el tema. Los campos obligatorios (nombre, slug único, categoría existente, precio en centavos entero ≥ 0, stock entero ≥ 0, dificultad válida, imágenes) SHALL validarse antes de guardar; los cambios SHALL persistirse en IndexedDB y reflejarse en Home, catálogo y detalle sin recompilar.

#### Scenario: Crear producto

- **WHEN** el admin completa el formulario de nuevo producto con datos válidos y guarda
- **THEN** el registro aparece en `products` con `id` único y slug normalizado
- **AND** el producto es visible en `/catalogo` y en la Home según su flag `featured`

#### Scenario: Slug duplicado

- **WHEN** el admin intenta guardar un producto con un slug ya existente en otro producto
- **THEN** el formulario muestra un error en español indicando que el slug está en uso
- **AND** no se crea ni modifica ningún registro

#### Scenario: Editar y eliminar producto

- **WHEN** el admin cambia el precio de un producto y luego elimina otro producto
- **THEN** el nuevo precio se refleja en las vistas de tienda tras recargar
- **AND** el producto eliminado desaparece de las vistas y del store `products`
- **AND** los pedidos existentes conservan su snapshot histórico de ítems

### Requirement: Gestión de pedidos y estados

`/admin` SHALL listar los pedidos con id, cliente, fecha, total, estado e ítems y permitir cambiar el estado entre `pendiente`, `confirmado`, `enviado`, `entregado` y `cancelado`. El cambio SHALL persistirse en `orders` y reflejarse en `/cuenta` y `/pedido/:id` del usuario afectado. Al cancelar un pedido, el diseño SHALL definir si se repone stock; el comportamiento elegido SHALL ser consistente y visible.

#### Scenario: Cambiar estado de pedido

- **WHEN** el admin cambia el estado de `BNS-0001` de `pendiente` a `enviado`
- **THEN** el registro en `orders` queda con estado `enviado`
- **AND** al abrir el usuario `/pedido/BNS-0001` ve el estado actualizado

#### Scenario: Cancelar pedido

- **WHEN** el admin cambia el estado de un pedido a `cancelado`
- **THEN** el pedido muestra estado `cancelado` y no puede volver a estados anteriores desde la UI
- **AND** se aplica la política de reposición de stock definida en `design.md`

### Requirement: Reset de datos de seed

`/admin` SHALL ofrecer una acción de “Restablecer datos demo” con confirmación explícita que re-ejecuta el seed forzado: restaura productos, categorías, artículos, reseñas y settings del seed a su versión actual, sin eliminar usuarios registrados ni pedidos existentes (los pedidos mantienen su snapshot). La operación SHALL ejecutarse de forma consistente y devolver el estado de la UI a los datos del seed.

#### Scenario: Reset controlado

- **WHEN** el admin confirma “Restablecer datos demo”
- **THEN** los productos editados vuelven a los valores del seed y los productos creados por el admin desaparecen
- **AND** los usuarios registrados y los pedidos existentes se conservan
- **AND** el carrito y favoritos que referencian productos eliminados se sanean para no dejar ítems huérfanos

#### Scenario: Cancelar confirmación

- **WHEN** el admin cierra el diálogo de confirmación sin aceptar
- **THEN** no se modifica ningún dato

### Requirement: Exportación e importación JSON

`/admin` SHALL permitir exportar un archivo JSON descargable con el contenido de todos los stores de `bonsai-store` (incluyendo un identificador de base/versión de esquema) e importar un JSON previamente exportado. La importación SHALL validar estructura y versión antes de escribir, pedir confirmación, y reemplazar los datos en una transacción consistente; un archivo inválido SHALL rechazarse sin modificar la base.

#### Scenario: Exportar base

- **WHEN** el admin pulsa “Exportar JSON”
- **THEN** se descarga un archivo `bonsai-store-export-*.json` con los stores y sus registros
- **AND** el archivo incluye `schemaVersion` y `exportedAt`

#### Scenario: Importar respaldo válido

- **WHEN** el admin selecciona un archivo exportado válido y confirma
- **THEN** los stores quedan con los registros del archivo y la UI refleja los datos importados
- **AND** el estado de sesión actual se mantiene o solicita login de forma explícita según diseño

#### Scenario: Importar archivo inválido

- **WHEN** el admin selecciona un JSON con estructura inválida o versión de esquema incompatible
- **THEN** se muestra un error en español explicando el motivo
- **AND** la base existente no se modifica
