# Spec Delta

## Purpose

Definir el esqueleto visual y funcional de la tienda de bonsáis: una SPA con la identidad del template Homzen intacta, un layout base con Header y Footer adaptados a "Bonsái & Raíz", una Home inicial alimentada por el seed local ampliado y una vista 404 estilizada, todo sin jQuery ni Bootstrap JS.

## ADDED Requirements

### Requirement: Identidad visual original cargada

La aplicación SHALL cargar los estilos, fuentes e iconos originales del template Homzen desde `public/theme/` (en el mismo orden de hojas que el `index.html` original: fuentes, iconos, Bootstrap CSS, Swiper CSS, Animate CSS y `styles.css`) y SHALL conservar las variables, tipografías y clases del template. Los archivos del tema SHALL servirse sin errores 404 y SHALL usar el favicon original.

#### Scenario: Carga inicial de la SPA

- **WHEN** se abre la aplicación en un navegador
- **THEN** la página aplica la fuente y los estilos del template (por ejemplo, la clase `.tf-btn` y el fondo/tipografía definidos en `styles.css`)
- **AND** los iconos de icomoon se renderizan desde las fuentes copiadas en `public/theme/fonts/`
- **AND** la pestaña muestra el favicon del template

#### Scenario: Recursos del tema faltantes

- **WHEN** se inspecciona la pestaña Network al cargar la aplicación
- **THEN** no hay solicitudes 404 para archivos de `public/theme/` ni de `public/images/bonsai/`

### Requirement: Sin jQuery ni Bootstrap JS

La aplicación SHALL NOT cargar `jquery`, `bootstrap.min.js`, `plugin.js`, `shortcodes.js`, `main.js` ni `carousel.js` como scripts globales; los comportamientos interactivos del shell SHALL implementarse con React y APIs nativas del navegador.

#### Scenario: Scripts cargados en el navegador

- **WHEN** se inspeccionan los scripts solicitados al cargar la aplicación
- **THEN** no aparece ninguna solicitud a archivos `jquery*`, `bootstrap.min.js`, `plugin.js`, `shortcodes.js`, `main.js` o `carousel.js`
- **AND** la consola no muestra errores de `$ is not defined` ni similares

### Requirement: Layout base con Header y Footer del template

La aplicación SHALL renderizar un layout persistente con un `<header>` que reutiliza las clases del header original (`main-header`, `header-fixed` u equivalentes del template) y un `<footer>` con las clases del footer original (`footer`), adaptados a la marca del demo y en español. La marca mostrada en el Header SHALL provenir de `meta.settings` (`name`) con valor por defecto "Bonsái & Raíz".

#### Scenario: Header y Footer visibles en cualquier ruta

- **WHEN** se abre `/`
- **THEN** el DOM contiene un `<header>` con las clases del template y el nombre de marca "Bonsái & Raíz"
- **AND** el DOM contiene un `<footer>` con las clases del template y enlaces/textos en español

#### Scenario: La marca sale de los settings locales

- **WHEN** se modifica `meta.settings.name` en `bonsai-store` y se recarga la aplicación
- **THEN** el Header muestra el nuevo nombre de marca
- **AND** el título del documento (`document.title`) refleja el nuevo nombre

#### Scenario: Layout responsive básico

- **WHEN** se visualiza la aplicación en anchos de viewport de 360px, 768px y 1440px
- **THEN** el layout ocupa el ancho del viewport sin scroll horizontal
- **AND** el Header, la Home y el Footer siguen siendo legibles sin solapamientos

### Requirement: Home esqueleto alimentada por el seed

La ruta `/` SHALL renderizar una sección de bienvenida con el estilo del template y una grilla de las primeras tarjetas de bonsái (clase `homeya-box` del template) construidas por un componente reutilizable a partir de los registros del store `products`. Cada tarjeta SHALL mostrar imagen, nombre, categoría, precio formateado en USD y un indicador de dificultad o edad proveniente del registro.

#### Scenario: Productos del seed en la Home

- **WHEN** se abre `/` con la base sembrada
- **THEN** se muestran las tarjetas de todos los productos del seed (30)
- **AND** cada tarjeta muestra la imagen en `public/images/bonsai/`, el nombre y el precio formateado en USD

#### Scenario: Cambio de datos en IndexedDB

- **WHEN** se modifica el nombre o precio de un producto en `products` y se recarga la página
- **THEN** la tarjeta correspondiente muestra el nuevo valor sin cambios de código

### Requirement: Ruta 404 estilizada

Cualquier ruta no definida SHALL renderizar una página 404 dentro del layout del template, con un mensaje en español y un enlace para volver a `/`, en lugar de una página de error del hosting o una pantalla vacía.

#### Scenario: Navegación a una ruta inexistente

- **WHEN** el usuario navega directamente a `/ruta-que-no-existe`
- **THEN** se muestra la vista 404 con estilos del template y un enlace a `/`
- **AND** no se ve la página 404 por defecto de Vercel ni una pantalla en blanco
