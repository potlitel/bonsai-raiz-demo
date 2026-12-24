# Spec Delta

## Purpose

Definir la Home del demo de bonsáis como réplica espejo de la Home del template Homzen: mismas secciones, markup, clases y estilos, con textos e imágenes de bonsáis y datos provenientes de IndexedDB.

## ADDED Requirements

### Requirement: Secciones espejo de la Home original

La ruta `/` SHALL renderizar, en el mismo orden del `index.html` original, las secciones equivalentes del template: hero slider con buscador, destacados con tabs, categorías/ubicaciones, servicios y contadores, beneficios, colección/destacados, testimonios, equipo, guías, partners y footer. Cada sección SHALL conservar el wrapper, la grilla y la jerarquía de clases originales del template.

#### Scenario: Recorrido completo de la Home

- **WHEN** un visitante abre `/`
- **THEN** la página muestra en orden las doce secciones equivalentes del template (hero, destacados, categorías, servicios/contadores, beneficios, colección, testimonios, equipo, guías, partners y footer)
- **AND** cada sección conserva las clases contenedoras originales (`flat-section`, `flat-section-v3`, `flat-property`, `flat-testimonial`, etc.)
- **AND** no aparecen textos ni imágenes de inmuebles del template original

#### Scenario: Fidelidad de estilos y markup

- **WHEN** se compara el DOM renderizado de una tarjeta `homeya-box` contra el markup original
- **THEN** contiene `archive-top`, `images-group`, `images-style`, `top`, `flag-tag`, `bottom`, `content`, `meta-list` y `archive-bottom`
- **AND** los estilos aplicados provienen de `/theme/css/styles.css` sin sobreescrituras que cambien colores, tipografías o proporciones del template

### Requirement: Hero slider y buscador con filtros

La sección hero SHALL conservar el slider original (`flat-slider home-1`) con slides de bonsáis y el formulario de búsqueda (`flat-tab-form`) con campos de categoría, rango de precio (inputs `type="range"` nativos), dificultad y búsqueda por texto. Al enviar, SHALL navegar a `/catalogo` con los filtros elegidos como query params (`category`, `min`, `max`, `difficulty`, `q`).

#### Scenario: Envío del buscador del hero

- **WHEN** el visitante elige la categoría `interior`, un rango de precio y la dificultad `principiante` y envía el formulario
- **THEN** la URL resultante es `/catalogo?category=interior&min=...&max=...&difficulty=principiante`
- **AND** se llega a la vista de catálogo sin recargar el documento completo

#### Scenario: Slider del hero

- **WHEN** el visitante permanece en `/` en un viewport de escritorio
- **THEN** el slider del hero muestra las diapositivas de bonsáis con el estilo `slider-banner` del template
- **AND** los controles de paginación/flechas del slider son operables y el slider es responsive en móvil

### Requirement: Destacados con tabs por categoría

La sección de destacados SHALL mostrar tarjetas `homeya-box` de productos marcados como `featured` desde el repositorio de productos, con tabs nativos (`nav-tab-item`, `nav-link-item`, `tab-pane`) para `Todos`, `Interior`, `Exterior`, `Shohin`, `Cascada` y `Bosque`. Al cambiar de tab SHALL filtrar las tarjetas por la categoría correspondiente sin recargar la página.

#### Scenario: Cambio de tab

- **WHEN** el visitante abre `/` y hace clic en el tab `Interior`
- **THEN** la grilla muestra solo productos cuya categoría es `interior`
- **AND** el tab activo recibe la clase `active` del template
- **AND** al elegir `Todos` se vuelven a mostrar todos los productos destacados del seed

#### Scenario: Datos desde IndexedDB

- **WHEN** se edita el nombre o precio de un producto destacado en `products` desde las herramientas del navegador y se recarga `/`
- **THEN** la tarjeta muestra el valor actualizado sin cambios de código

### Requirement: Secciones pobladas desde datos locales

Las secciones de categorías, testimonios, guías, equipo y partners SHALL obtener su contenido desde IndexedDB (`categories`, `reviews`, `articles`, `meta.content`) a través de repositorios; la UI SHALL NOT importar JSON de seed ni contener listas de productos hardcodeadas. Cada tarjeta de categoría SHALL mostrar imagen y nombre y navegar a `/catalogo?category=<slug>`; cada ítem de guía SHALL navegar a `/guias/:slug`; las imágenes SHALL usar las mismas proporciones/recortes que el template.

#### Scenario: Categorías navegables

- **WHEN** el visitante hace clic en la tarjeta de la categoría `Interior`
- **THEN** navega a `/catalogo?category=interior`

#### Scenario: Guía desde la Home

- **WHEN** el visitante hace clic en una tarjeta de `Latest news`
- **THEN** navega a la ruta `/guias/<slug>` del artículo mostrado

#### Scenario: Contenido editorial ausente

- **WHEN** el seed no define partners o equipo en `meta.content`
- **THEN** la sección correspondiente no lanza errores y se muestra vacía o con su estado alternativo estilizado

### Requirement: Newsletter y footer fieles al template

La Home SHALL renderizar el footer original (`footer`, `top-footer`, `inner-footer`, `bottom-footer`, `footer-cl-1` a `footer-cl-4`) con marca, contacto, enlaces, redes y formulario de newsletter en español; el formulario SHALL ser funcional en fases posteriores, pero en esta fase SHALL mostrar validación básica de email y un mensaje de confirmación visible sin navegar a `#`.

#### Scenario: Envío del newsletter en Fase 1

- **WHEN** el visitante ingresa un email válido en el formulario del footer y lo envía
- **THEN** el formulario no navega ni recarga la página
- **AND** muestra un mensaje de confirmación en español estilizado con el tema

#### Scenario: Email inválido

- **WHEN** el visitante envía el formulario con un email inválido o vacío
- **THEN** se muestra un mensaje de error en español junto al campo y no se envía nada
