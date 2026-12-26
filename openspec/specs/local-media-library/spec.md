# local-media-library Specification

## Purpose

Definir una biblioteca reutilizable de imágenes locales de `/images/bonsai` para los formularios del invernadero, con búsqueda, agrupación, URL manual y una subida de archivo simulada que nunca persiste binarios ni base64.

## Requirements

### Requirement: Selector reutilizable de imágenes

Los campos de imagen de productos (galería e imagen principal), categorías, guías y secciones de contenido de la Home SHALL usar un selector reutilizable que permita elegir una imagen de la biblioteca local, escribir una URL manual o abrir la subida simulada. Al elegir una imagen SHALL actualizarse la vista previa del formulario y el valor persistido con la ruta o URL seleccionada.

#### Scenario: Elegir imagen para una categoría

- **WHEN** el admin abre el selector en el formulario de una categoría, elige una imagen y guarda
- **THEN** la categoría persiste la ruta de la imagen elegida
- **AND** la vista previa de la categoría y su tarjeta en el catálogo muestran esa imagen

#### Scenario: Galería de producto

- **WHEN** el admin agrega y reordena imágenes en la galería de un producto
- **THEN** el formulario conserva las rutas elegidas en el orden indicado
- **AND** la ficha pública muestra la primera imagen como principal y las demás como miniaturas

#### Scenario: Selección en guías y contenido de Home

- **WHEN** el admin elige una imagen de la biblioteca para una guía o para un miembro del equipo
- **THEN** el valor del campo se actualiza con la ruta local y la vista previa muestra la imagen
- **AND** al guardar, la ruta persiste en la guía o en `meta.content`

### Requirement: Biblioteca local agrupada y buscable

El selector SHALL listar las imágenes disponibles bajo `/images/bonsai`, agrupadas por carpeta o colección y con miniaturas, nombre de archivo y ruta. SHALL ofrecer búsqueda por nombre o ruta sin distinguir mayúsculas, estado vacío en español y una acción para limpiar la búsqueda; las miniaturas SHALL usar carga diferida.

#### Scenario: Explorar por grupos

- **WHEN** el admin abre la biblioteca
- **THEN** ve las imágenes de `/images/bonsai` agrupadas por colección, incluidas las de productos y las del equipo
- **AND** cada miniatura muestra o permite identificar su nombre de archivo

#### Scenario: Buscar imágenes

- **WHEN** el admin escribe “team” o “ficus” en la búsqueda
- **THEN** solo se muestran las imágenes cuyo nombre o ruta coincide sin distinguir mayúsculas
- **AND** el contador o agrupación refleja los resultados visibles

#### Scenario: Búsqueda sin resultados

- **WHEN** la búsqueda no coincide con ninguna imagen
- **THEN** se muestra un estado vacío en español con opción de limpiar la búsqueda
- **AND** la lista no queda rota ni vacía sin explicación

### Requirement: Selección mediante URL manual validada

El selector SHALL permitir escribir una URL manual y mostrar su vista previa. SHALL aceptar rutas locales bajo `/images/bonsai/` o URLs absolutas `http://` y `https://`; SHALL rechazar valores vacíos, esquemas `data:`, `blob:` o `javascript:` y URLs mal formadas con un error en español antes de guardar.

#### Scenario: URL externa válida

- **WHEN** el admin escribe `https://cdn.ejemplo.test/bonsai.jpg` y confirma
- **THEN** la imagen se acepta como valor del campo y se muestra la vista previa
- **AND** al guardar el formulario se persiste la URL `https://...` en el registro correspondiente

#### Scenario: Ruta local válida

- **WHEN** el admin escribe `/images/bonsai/olivo.jpg`
- **THEN** el campo acepta la ruta y muestra la imagen local
- **AND** al guardar se persiste exactamente esa ruta

#### Scenario: Esquema prohibido o URL mal formada

- **WHEN** el admin intenta usar `data:image/png;base64,...`, `blob:...`, `javascript:...` o una URL sin formato válido
- **THEN** se muestra un error en español explicando los formatos admitidos
- **AND** el formulario no guarda ese valor

### Requirement: Persistencia exclusiva de referencias de imagen

Los registros de productos, categorías, guías, contenido de la Home y los respaldos JSON SHALL almacenar únicamente rutas o URLs de imagen como cadenas. SHALL NOT persistirse contenido base64 (`data:`), URLs `blob:` ni binarios de archivo en IndexedDB.

#### Scenario: Inspeccionar datos guardados

- **WHEN** el admin guarda productos, categorías, guías y contenido usando imágenes de la biblioteca o URLs
- **THEN** todos los campos de imagen guardan cadenas de ruta o URL
- **AND** ningún registro de IndexedDB contiene una cadena que empiece por `data:image` o `blob:`

#### Scenario: Respaldo JSON sin binarios

- **WHEN** el admin exporta un respaldo después de usar el selector
- **THEN** el JSON contiene solo las rutas o URLs de imagen
- **AND** el tamaño y contenido del respaldo no incluyen datos base64 de archivos

### Requirement: Subida simulada de archivo sin persistencia

El selector SHALL ofrecer una zona de carga de archivo que acepte imágenes `image/jpeg`, `image/png`, `image/webp` o `image/gif` de hasta 5 MB. Un archivo válido SHALL mostrar una vista previa temporal claramente etiquetada como subida simulada; el archivo SHALL NOT subirse a ningún servidor, SHALL NOT asignarse al valor persistido del formulario y SHALL liberarse al cerrar o cambiar la selección.

#### Scenario: Seleccionar una imagen local

- **WHEN** el admin elige un archivo JPEG válido de 1 MB
- **THEN** se muestra una vista previa temporal con un aviso de que la subida es simulada y no se guarda
- **AND** no se realiza ninguna petición de red ni se escribe el archivo en IndexedDB

#### Scenario: Archivo inválido o demasiado grande

- **WHEN** el admin elige un archivo que no es de tipo imagen admitido o supera 5 MB
- **THEN** se muestra un error en español indicando el motivo
- **AND** no se genera una vista previa utilizable ni se altera el valor del campo

#### Scenario: Cerrar la subida simulada

- **WHEN** el admin cierra el selector con una vista previa temporal activa
- **THEN** la vista previa temporal se descarta y el campo conserva la última imagen de biblioteca o URL confirmada
- **AND** el formulario sigue siendo válido para guardar solo con esa referencia

### Requirement: Selector accesible y sin efectos de red de escritura

El selector SHALL ser operable con teclado, mantener foco visible, cerrarse con Escape y devolver el foco al control que lo abrió. Las imágenes SHALL tener texto alternativo derivado del nombre o del campo de alt cuando aplique. El selector SHALL NOT realizar peticiones de escritura ni cargas binarias a servicios externos.

#### Scenario: Operar con teclado

- **WHEN** el admin abre el selector, busca con el teclado, elige una imagen y pulsa Escape
- **THEN** la selección se aplica al formulario y el foco vuelve al botón que abrió el selector
- **AND** el diálogo no deja foco atrapado fuera de su contenido durante la interacción

#### Scenario: Red sin peticiones de escritura

- **WHEN** el admin abre la biblioteca, busca y usa la subida simulada
- **THEN** las miniaturas locales se cargan desde el origen de la aplicación
- **AND** no se envía ningún método de escritura HTTP ni se solicitan recursos a servicios de carga externos
