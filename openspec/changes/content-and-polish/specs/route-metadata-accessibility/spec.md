# Spec Delta

## Purpose

Definir metadatos por ruta y accesibilidad básica del demo sin alterar el diseño espejo del template.

## ADDED Requirements

### Requirement: Metadatos por ruta

La SPA SHALL actualizar en cada navegación `document.title`, `meta description`, `link rel="canonical"` y etiquetas Open Graph/Twitter básicas (`og:title`, `og:description`, `og:type`, `og:url`) con valores específicos de la vista actual y el nombre de marca desde `meta.settings`. El documento SHALL declarar `lang="es"`.

#### Scenario: Título en Home y en detalle

- **WHEN** el visitante está en `/` y navega a `/producto/<slug>`
- **THEN** el título del documento cambia de la Home al nombre del producto + marca
- **AND** `meta description` y `og:title` reflejan la nueva vista
- **AND** el atributo `lang` del `<html>` es `es`

#### Scenario: Ruta 404

- **WHEN** el visitante abre una ruta inexistente
- **THEN** el título del documento indica “Página no encontrada” con la marca

### Requirement: Navegación por teclado y foco visible

Todos los controles interactivos (enlaces, botones, inputs, selects, tabs, acordeones, modales y menú móvil) SHALL ser operables con teclado y mostrar un indicador de foco visible compatible con el tema. Los modales y el menú móvil SHALL gestionar el foco: al abrirse mueven el foco dentro, lo atrapan mientras están abiertos, cierran con Escape y lo devuelven al elemento disparador. Los campos de formulario SHALL tener `<label>` asociado o `aria-label`.

#### Scenario: Modal con teclado

- **WHEN** el visitante abre el modal de login con teclado y pulsa Tab repetidamente
- **THEN** el foco permanece dentro del modal hasta cerrarlo
- **AND** al pulsar Escape se cierra y el foco vuelve al botón que lo abrió

#### Scenario: Foco visible

- **WHEN** el visitante navega con Tab por el header y un formulario
- **THEN** cada elemento enfocado muestra un contorno visible sin romper el layout

### Requirement: Semántica y atributos accesibles

La aplicación SHALL incluir un enlace “Saltar al contenido” visible al enfocarse, un único `<h1>` por página, landmarks (`header`, `main`, `nav`, `footer`) y atributos `aria-*` en tabs, modales, contadores y formularios. Las imágenes informativas SHALL tener `alt` descriptivo y las decorativas `alt=""`.

#### Scenario: Skip link

- **WHEN** el visitante pulsa Tab como primera acción en la página
- **THEN** aparece el enlace “Saltar al contenido” y al activarlo el foco pasa al `<main>`

#### Scenario: Tabs semánticos

- **WHEN** se inspecciona un tab de destacados
- **THEN** el contenedor tiene `role="tablist"`, cada botón `role="tab"` con `aria-selected` y cada panel `role="tabpanel"` asociado
