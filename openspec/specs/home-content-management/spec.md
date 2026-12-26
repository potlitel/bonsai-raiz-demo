# home-content-management Specification

## Purpose

Permitir administrar desde El invernadero el contenido completo de la Home por secciones (`hero`, `services`, `counters`, `benefits`, `team`, `partners` y `contact`), con edición de colecciones, validación, vista previa fiel y guardado independiente por sección.

## Requirements

### Requirement: Navegación y edición por secciones de la Home

La sección Contenido de `/admin` SHALL ofrecer las subsecciones `hero`, `services`, `counters`, `benefits`, `team`, `partners` y `contact`, cargando los valores persistidos de `meta.content`. Cada subsección SHALL permitir editar sus campos con controles nativos estilizados y conservar intactas las demás secciones hasta guardar.

#### Scenario: Cargar contenido persistido

- **WHEN** el admin abre la subsección `hero` de Contenido con el seed
- **THEN** ve las 3 diapositivas con su imagen, título, destacado, subtítulo y texto alternativo actuales
- **AND** puede cambiar entre las siete subsecciones sin perder los datos persistidos

#### Scenario: Cambiar una sección no altera otras

- **WHEN** el admin edita y guarda únicamente `partners`
- **THEN** `partners` contiene los nuevos datos en `meta.content`
- **AND** `hero`, `services`, `counters`, `benefits`, `team` y `contact` conservan exactamente sus valores anteriores

### Requirement: Gestión de colecciones e ítems ordenables

Las secciones de colección (`hero`, `services`, `counters`, `benefits`, `team` y `partners`) SHALL permitir agregar ítems con identificador único, eliminarlos y reordenarlos hacia arriba o abajo. El orden resultante SHALL reflejarse en la vista previa y en la Home pública tras guardar.

#### Scenario: Agregar una diapositiva

- **WHEN** el admin agrega una nueva diapositiva al hero, completa sus campos y guarda
- **THEN** se persiste al final de `hero` con un `id` único
- **AND** aparece en la vista previa y en el carrusel de la Home pública

#### Scenario: Reordenar y eliminar ítems

- **WHEN** el admin reordena dos socios y elimina otro, y después guarda
- **THEN** la Home muestra los socios en el nuevo orden sin el eliminado
- **AND** los `id` de los ítems restantes no cambian

#### Scenario: Editar un contador

- **WHEN** el admin cambia el valor y la etiqueta de un contador y guarda
- **THEN** la Home pública muestra el nuevo valor y etiqueta en la sección correspondiente

### Requirement: Validación por sección de contenido

Al guardar una subsección SHALL validarse: al menos un ítem en cada colección; campos de texto obligatorios no vacíos; `value` de contadores entero ≥ 0; iconos de `services` y `benefits` pertenecientes al conjunto conocido del template; imágenes no vacías y textos alternativos en `hero` y `team`; y en `contact`, descripción, dirección, teléfono y email con formato válido. Los errores SHALL mostrarse en español sin persistir.

#### Scenario: Contador con valor inválido

- **WHEN** el admin introduce `-5` o `2.5` como valor de un contador e intenta guardar
- **THEN** se muestra un error en español junto al campo
- **AND** `meta.content` no se modifica

#### Scenario: Icono desconocido

- **WHEN** el formulario de un servicio o beneficio recibe un icono fuera del conjunto permitido
- **THEN** el guardado se rechaza con un mensaje en español
- **AND** el contenido público no cambia

#### Scenario: Colección vacía

- **WHEN** el admin elimina el último socio o la última diapositiva e intenta guardar
- **THEN** se muestra un error indicando que la sección necesita al menos un ítem
- **AND** la sección conserva su contenido persistido anterior

#### Scenario: Email de contacto inválido

- **WHEN** el admin guarda `contact` con un email sin formato válido
- **THEN** se muestra un error en el campo email y no se guarda la sección
- **AND** Footer y `/cuenta` siguen mostrando el contacto anterior

### Requirement: Vista previa del contenido con cambios sin guardar

Cada subsección SHALL ofrecer una vista previa que refleje los cambios aún no guardados con la misma estructura y estilos de la sección pública correspondiente. La vista previa SHALL actualizarse al editar o reordenar ítems y no SHALL modificar los datos persistidos ni la Home pública.

#### Scenario: Vista previa de hero sin guardar

- **WHEN** el admin cambia el título de una diapositiva del hero y observa la vista previa antes de guardar
- **THEN** la vista previa muestra el nuevo título con el diseño de la sección hero
- **AND** la Home pública y `meta.content` mantienen el título anterior

#### Scenario: Vista previa de contacto

- **WHEN** el admin modifica el teléfono en `contact` sin guardar
- **THEN** la vista previa muestra el nuevo teléfono
- **AND** el Footer y `/cuenta` mantienen el teléfono persistido

### Requirement: Guardado por sección y descarte seguro

Cada subsección SHALL guardarse de forma independiente y SHALL indicar si tiene cambios sin guardar. “Descartar cambios” SHALL restaurar los valores persistidos de esa subsección; cambiar de subsección con cambios pendientes SHALL pedir confirmación antes de descartarlos.

#### Scenario: Guardar una sección y recargar

- **WHEN** el admin guarda cambios de `services` y recarga `/admin`
- **THEN** la subsección `services` muestra los cambios persistidos
- **AND** el indicador de cambios sin guardar desaparece

#### Scenario: Descartar cambios

- **WHEN** el admin modifica `team` y pulsa “Descartar cambios” confirmando
- **THEN** el editor y la vista previa vuelven a los valores persistidos
- **AND** `meta.content` no cambia

#### Scenario: Cambiar de subsección con cambios pendientes

- **WHEN** el admin intenta cambiar de subsección con cambios sin guardar
- **THEN** aparece una confirmación para descartar o permanecer en la subsección actual
- **AND** si cancela, los cambios editados siguen presentes

### Requirement: Propagación del contenido a Home

Tras guardar una subsección, los cambios SHALL reflejarse en la Home pública sin recargar la aplicación y manteniendo el orden de secciones del template. La Home SHALL seguir mostrando los componentes y estilos originales con el contenido actualizado.

#### Scenario: Guardar servicios y ver la Home

- **WHEN** el admin guarda un cambio en `services` y navega a `/`
- **THEN** la sección de servicios muestra el título y descripción actualizados
- **AND** las demás secciones y el orden general de la Home no cambian

#### Scenario: Reordenar el equipo

- **WHEN** el admin reordena los miembros de `team` y guarda
- **THEN** la Home muestra los miembros en el nuevo orden con sus imágenes y textos alternativos

### Requirement: Contacto actualizado en Footer y tarjeta de asesoría

Guardar la subsección `contact` SHALL actualizar la descripción, dirección, teléfono y email mostrados en el Footer y en la tarjeta de asesoría de `/cuenta`. Los enlaces de email y teléfono SHALL usar los valores actualizados.

#### Scenario: Actualizar teléfono y email

- **WHEN** el admin cambia el teléfono y el email de `contact` y guarda
- **THEN** el Footer muestra los nuevos datos con enlaces `tel:` y `mailto:` actualizados
- **AND** la tarjeta de asesoría de `/cuenta` muestra el nuevo email y teléfono con enlaces actualizados

#### Scenario: Actualizar descripción y dirección

- **WHEN** el admin cambia la descripción y la dirección de `contact` y guarda
- **THEN** Footer y la tarjeta de asesoría de `/cuenta` reflejan los nuevos textos sin recargar la página
- **AND** el resto del contenido de la Home permanece sin cambios
