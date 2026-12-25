# commerce-toasts Specification

## Purpose

Definir el sistema de notificaciones efímeras (toasts) del demo con apariencia coherente al template Homzen para confirmar o advertir acciones de carrito, favoritos y formularios.

## Requirements

### Requirement: Toasts nativos con estilos del tema

La aplicación SHALL mostrar toasts no modales para confirmar acciones (producto agregado, favorito guardado, copia/errores de stock) posicionados de forma consistente, con colores/tipografía del template, cierre automático a los pocos segundos y cierre manual. Los toasts SHALL renderizarse en un contenedor accesible (`aria-live="polite"`) fuera del flujo de las tarjetas y SHALL NOT requerir librerías externas.

#### Scenario: Toast de confirmación

- **WHEN** el visitante agrega un producto al carrito
- **THEN** aparece un toast con el mensaje de confirmación y el nombre del producto
- **AND** el toast se cierra automáticamente tras unos segundos o al pulsar su botón de cierre
- **AND** el resto de la interfaz sigue siendo interactiva mientras el toast está visible

#### Scenario: Varios toasts simultáneos

- **WHEN** el visitante realiza dos acciones rápidas que generan toasts
- **THEN** ambos se apilan sin tapar el header ni los controles principales
- **AND** cada uno se cierra según su propio temporizador

### Requirement: Mensajes accesibles y en español

Los toasts SHALL usar mensajes claros en español y anunciarse a tecnologías asistivas mediante `role="status"` o `aria-live`; los errores SHALL usar `role="alert"` o un tono visual diferenciado del tema.

#### Scenario: Error de stock anunciado

- **WHEN** el visitante intenta agregar más unidades que el stock disponible
- **THEN** el toast de error muestra el mensaje de stock insuficiente
- **AND** se anuncia como alerta para lectores de pantalla
