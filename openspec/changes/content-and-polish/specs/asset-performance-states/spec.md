# Spec Delta

## Purpose

Definir la optimización de imágenes y los estados de carga, vacío y error del demo, manteniendo la fidelidad visual del template.

## ADDED Requirements

### Requirement: Imágenes optimizadas y carga diferida

Las imágenes de productos, guías y categorías SHALL servirse en formato WebP (con las originales conservadas como respaldo si aplica) en dimensiones adecuadas a su uso en tarjetas y detalle, con `width`/`height` o relación de aspecto CSS para evitar saltos de layout. Las imágenes fuera del primer viewport SHALL usar `loading="lazy"` y `decoding="async"`; las críticas del primer viewport (logo textual/hero) SHALL cargarse con prioridad adecuada sin bloquear el render.

#### Scenario: Imágenes bajo el pliegue

- **WHEN** se inspecciona una tarjeta de producto fuera del primer viewport
- **THEN** su imagen usa WebP con dimensiones explícitas y `loading="lazy"`
- **AND** al hacer scroll la imagen se carga sin desplazar el contenido (sin CLS perceptible)

#### Scenario: Fidelidad de recorte

- **WHEN** se comparan las tarjetas de producto antes y después de la conversión a WebP
- **THEN** las proporciones y recortes coinciden con el diseño original del template

### Requirement: Estados de carga, vacío y error estilizados

Las vistas que dependen de IndexedDB (Home, Catálogo, Detalle, Guías, Cuenta, Admin) SHALL mostrar un estado de carga coherente con el tema mientras resuelven datos, un estado vacío con mensaje y acción sugerida cuando no hay registros, y un estado de error recuperable con reintento cuando falla la apertura o lectura de IndexedDB. Ningún estado SHALL dejar la pantalla en blanco ni un spinner infinito.

#### Scenario: Base bloqueada en vista de catálogo

- **WHEN** la apertura de IndexedDB falla al abrir `/catalogo`
- **THEN** se muestra un estado de error estilizado en español con explicación y botón “Reintentar”
- **AND** la consola no contiene errores no capturados

#### Scenario: Carga inicial

- **WHEN** se abre la Home con IndexedDB lento
- **THEN** se muestra un estado de carga con los estilos del tema hasta que los datos están listos
- **AND** el estado de carga desaparece al completar la carga
