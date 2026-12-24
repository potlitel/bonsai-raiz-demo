# Spec Delta

## Purpose

Definir la fidelidad responsive de la Home portada respecto al template Homzen en los tres anchos de referencia del proyecto, sin scroll horizontal ni solapamientos.

## ADDED Requirements

### Requirement: Fidelidad responsive en 360px, 768px y 1440px

La Home SHALL verse sin scroll horizontal (`document.documentElement.scrollWidth <= window.innerWidth`) en viewports de 360×800, 768×1024 y 1440×900, respetando los breakpoints CSS originales (`col-*`, media queries de `styles.css`) y sin solapamientos entre header, hero, secciones, footer y botones flotantes.

#### Scenario: Viewport móvil de 360px

- **WHEN** se abre `/` a 360×800
- **THEN** el contenido ocupa el ancho del viewport sin scroll horizontal
- **AND** el header muestra el botón hamburguesa y no los enlaces de escritorio
- **AND** las tarjetas se apilan en una columna legible

#### Scenario: Viewport tablet de 768px

- **WHEN** se abre `/` a 768×1024
- **THEN** las grillas usan las columnas del breakpoint `md` del template
- **AND** no hay scroll horizontal ni textos cortados fuera de sus tarjetas

#### Scenario: Viewport escritorio de 1440px

- **WHEN** se abre `/` a 1440×900
- **THEN** las secciones reproducen la composición de columnas del template original
- **AND** el hero y los carruseles ocupan el ancho previsto por el contenedor `.container`

### Requirement: Imágenes con proporciones del template

Las imágenes de productos, categorías, hero, equipo y guías SHALL respetar las proporciones y recortes (`object-fit`/`aspect-ratio`) de las imágenes originales del template, de modo que las tarjetas mantengan la misma altura y alineación. Cada imagen SHALL tener atributo `alt` descriptivo en español.

#### Scenario: Tarjetas alineadas

- **WHEN** se muestran varias tarjetas `homeya-box` en una misma fila de la Home
- **THEN** todas las imágenes tienen la misma relación de aspecto y las tarjetas quedan alineadas
- **AND** el texto alternativo de cada imagen describe el bonsái o la sección

### Requirement: Sin regresiones visuales por CSS adicional

Cualquier CSS nuevo agregado en `src/styles/` SHALL ser mínimo y aditivo, enfocado en comportamientos nativos (estados de foco, modales sin Bootstrap JS, animaciones) y SHALL NOT modificar selectores existentes de `styles.css` que alteren colores, tipografías, espaciados o proporciones del template.

#### Scenario: Revisión de overrides

- **WHEN** se revisan los archivos de `src/styles/` y el CSS computado de un elemento `.tf-btn` y una card `.homeya-box`
- **THEN** los valores computados de color, fuente, padding y borde coinciden con los del template original
- **AND** los overrides nuevos se limitan a clases o estados no cubiertos por el template
