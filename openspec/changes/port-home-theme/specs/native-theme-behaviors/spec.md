# Spec Delta

## Purpose

Definir la reescritura nativa en React/TS de los comportamientos interactivos del template Homzen, sin jQuery, Bootstrap JS, WOW.js, nice-select ni noUiSlider, conservando Swiper vendor del template y la apariencia visual original.

## ADDED Requirements

### Requirement: Menú móvil y navegación del header

El menú móvil SHALL abrirse y cerrarse con el botón `mobile-nav-toggler`, el botón `close-btn` y el backdrop, mostrando el mismo estilo y contenido del menú original; SHALL cerrar con tecla Escape y al navegar a otra ruta. El header SHALL aplicar la clase de estado fijo al hacer scroll (corrigiendo la lógica de `headerFixed()` del template) sin saltos de layout.

#### Scenario: Abrir y cerrar menú móvil en 360px

- **WHEN** el visitante en viewport de 360px pulsa el botón hamburguesa
- **THEN** se muestra el panel del menú móvil con las opciones del template en español
- **AND** al pulsar el botón de cierre o el backdrop el panel se oculta
- **AND** al pulsar Escape el panel se oculta

#### Scenario: Header fijo tras scroll

- **WHEN** el visitante hace scroll vertical hacia abajo en `/`
- **THEN** el header refleja el estado fijo con la clase prevista por el CSS del template
- **AND** no se produce desplazamiento ni hueco artificial en el layout

### Requirement: Tabs y modales nativos

Los tabs de la Home SHALL implementarse con estado React y atributos `role="tablist"`, `role="tab"`, `aria-selected` y `role="tabpanel"`, operables con clic y teclado (flechas/Enter/Espacio). Los modales de login y registro SHALL conservar el markup `.modal.fade` y `.flat-account.bg-surface`, abrirse y cerrarse sin Bootstrap JS, cerrar con Escape y clic en backdrop, y exponer `role="dialog"` y `aria-modal="true"`.

#### Scenario: Navegación de tabs con teclado

- **WHEN** el foco está en el tab activo de destacados y el visitante pulsa la flecha derecha
- **THEN** el foco y la selección pasan al siguiente tab
- **AND** el panel visible corresponde al tab seleccionado

#### Scenario: Modal de login

- **WHEN** el visitante pulsa el enlace de login del header
- **THEN** el modal con el markup `flat-account` del template se muestra centrado sobre el backdrop
- **AND** al pulsar Escape o el botón `close-modal` el modal se cierra y el foco vuelve al elemento que lo abrió

### Requirement: Preloader, botón volver arriba y contadores

La aplicación SHALL ocultar el preloader (`preload preload-container`) al completar la carga inicial sin bloquear la interfaz más de lo necesario. El botón `progress-wrap` SHALL mostrar/ocultar el indicador de scroll y llevar al inicio al pulsarlo. Los contadores (`tf-counter`) SHALL animarse hasta su valor final cuando entran en viewport.

#### Scenario: Carga inicial

- **WHEN** se abre `/` con la app compilada
- **THEN** el preloader se muestra durante la carga y se oculta al quedar lista la vista
- **AND** no queda un overlay bloqueando la interacción

#### Scenario: Contadores visibles

- **WHEN** el visitante hace scroll hasta la sección de contadores
- **THEN** los números se animan desde 0 hasta el valor definido en los datos de la sección
- **AND** al salir y volver a entrar en viewport no se reinician de forma errática

### Requirement: Animaciones al scroll sin WOW.js

Las animaciones de entrada de secciones SHALL reproducirse con `IntersectionObserver` agregando las clases de `animate.css` usadas por el template (`fadeInUpSmall`, `fadeIn`, etc.) y respetando `prefers-reduced-motion`. No SHALL cargarse `WOW.js` ni `animation_heading.js`.

#### Scenario: Animación al hacer scroll

- **WHEN** el visitante hace scroll hasta la sección de testimonios
- **THEN** la sección recibe la clase de animación del template y se muestra con la transición definida en `animate.css`
- **AND** el contenido es visible si el observer no está disponible o el usuario prefiere movimiento reducido

#### Scenario: Preferencia de movimiento reducido

- **WHEN** el sistema operativo informa `prefers-reduced-motion: reduce`
- **THEN** los elementos animados se muestran directamente en su estado final sin animación de entrada

### Requirement: Controles nativos y Swiper vendor

Los sliders de precio SHALL usar `<input type="range">` nativos estilizados con el CSS del template, los selects SHALL ser `<select>` nativos estilizados y los botones de cantidad SHALL ser `<button>` nativos. Los carruseles de categorías, testimonios y partners SHALL usar la copia vendor `swiper-bundle.min.js` del template, cargada localmente desde `/theme/js/`, sin CDN externo.

#### Scenario: Sin librerías prohibidas

- **WHEN** se inspecciona la pestaña Network al abrir `/`
- **THEN** no se solicitan `jquery.min.js`, `bootstrap.min.js`, `plugin.js`, `wow.min.js`, `jquery.nice-select.min.js`, `rangle-slider.js`, `main.js`, `shortcodes.js` ni `carousel.js`
- **AND** la consola no muestra errores de scripts

#### Scenario: Carrusel de partners

- **WHEN** el visitante visualiza la sección de partners en escritorio
- **THEN** el carrusel se inicializa con Swiper vendor local e muestra los ítems definidos en los datos
- **AND** las flechas/paginación funcionan según la configuración del template
