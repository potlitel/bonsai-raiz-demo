# Spec Delta

## Purpose

Definir la calidad verificable del demo mediante pruebas end-to-end reproducibles del flujo crítico, persistencia, administración y responsive, más umbrales mínimos de Lighthouse.

## ADDED Requirements

### Requirement: Suite E2E reproducible con Playwright

El proyecto SHALL incluir Playwright como dependencia de desarrollo no runtime y una suite ejecutable con `npm run test:e2e` contra el build servido con `npm run preview`. La suite SHALL cubrir el flujo crítico de compra, persistencia, admin, guías y newsletter, partiendo cada test de un contexto limpio.

#### Scenario: Ejecución completa en verde

- **WHEN** se ejecuta `npm run build` y luego `npm run test:e2e`
- **THEN** todos los tests de la suite terminan en estado passed
- **AND** la suite no requiere backend ni variables de entorno externas

#### Scenario: Persistencia tras recarga

- **WHEN** el test agrega un producto al carrito y recarga la página
- **THEN** el carrito y el badge del header conservan el producto tras la recarga
- **AND** el test verifica el contenido visible, no solo el estado en memoria

### Requirement: Cobertura del flujo de compra y administración

La suite SHALL verificar que el checkout con cupón descuenta stock, crea el pedido con número `BNS-XXXX`, vacía el carrito y aparece en `/cuenta`; y que el admin puede editar un producto y cambiar el estado de un pedido con reflejo en la tienda y en la vista del cliente. También SHALL verificar que un cliente sin rol admin no accede a `/admin`.

#### Scenario: Compra end-to-end

- **WHEN** el test se registra, agrega un producto, aplica `BONSAI10`, completa envío y confirma
- **THEN** ve la confirmación con número de pedido y el carrito vacío
- **AND** al abrir `/cuenta` el pedido aparece con estado `pendiente`

#### Scenario: Permisos de admin

- **WHEN** el test inicia sesión con el usuario cliente demo y navega a `/admin`
- **THEN** ve el mensaje de acceso denegado y no el panel de administración

### Requirement: Cobertura responsive en tres viewports

La suite SHALL ejecutarse o incluir verificaciones en viewports de 360×800, 768×1024 y 1440×900 comprobando ausencia de scroll horizontal en Home, Catálogo, Detalle, Carrito y Checkout, y visibilidad de los elementos clave de navegación y compra.

#### Scenario: Sin scroll horizontal

- **WHEN** se mide `document.documentElement.scrollWidth <= window.innerWidth` en las rutas principales en los tres viewports
- **THEN** la condición se cumple en todas las rutas y viewports evaluados
- **AND** el botón de menú móvil está visible en 360px y oculto en 1440px

### Requirement: Umbrales de Lighthouse

La aplicación desplegada o el preview de producción SHALL alcanzar en Lighthouse (móvil) al menos: Performance ≥ 80, Accessibility ≥ 90, Best Practices ≥ 90 y SEO ≥ 90. Los resultados SHALL registrarse en `docs/qa-report.md` junto con la URL/fecha del build evaluado y los hallazgos corregidos o aceptados.

#### Scenario: Reporte de Lighthouse

- **WHEN** se ejecuta Lighthouse sobre la Home y una ficha de producto del build de producción
- **THEN** las cuatro categorías alcanzan los umbrales mínimos definidos
- **AND** `docs/qa-report.md` contiene las puntuaciones, fecha y hallazgos pendientes justificados

### Requirement: Matriz de revisión manual de fidelidad

Antes del cierre SHALL completarse una revisión manual documentada en `docs/qa-report.md` comparando el demo con el template original en 360/768/1440 para Home, Catálogo, Detalle y Carrito, registrando cualquier divergencia visual intencional o pendiente.

#### Scenario: Evidencia de revisión visual

- **WHEN** se revisa la matriz de fidelidad de `docs/qa-report.md`
- **THEN** cada vista y viewport tiene estado (OK / divergencia justificada / corregida)
- **AND** las divergencias no justificadas cuentan con tarea de corrección antes de producción
