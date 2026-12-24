# Spec Delta

## Purpose

Definir la transparencia del demo: aviso visible de que los datos son locales y los pagos simulados, más textos legales coherentes en la interfaz.

## ADDED Requirements

### Requirement: Banner de “Demo local”

La aplicación SHALL mostrar un banner visible y estilizado con el tema que indique que se trata de un demo local, que los datos (carrito, cuenta, pedidos) viven solo en este navegador y que los pedidos no llegan a una tienda real. El banner SHALL poder descartarse por sesión y SHALL ser accesible por teclado y lectores de pantalla.

#### Scenario: Primer acceso al demo

- **WHEN** el visitante abre la aplicación por primera vez en la sesión del navegador
- **THEN** el banner de demo local es visible y su texto explica las limitaciones en español
- **AND** puede cerrarse con un botón operable por teclado
- **AND** al recargar dentro de la misma sesión no vuelve a mostrarse si fue descartado

### Requirement: Aviso de pago simulado en checkout

La ruta `/checkout` SHALL mostrar de forma destacada un aviso de que el pago es simulado, que no se solicitarán ni procesarán datos reales de tarjeta y que el pedido solo se guarda en el navegador. El botón de confirmar SHALL dejar clara la simulación.

#### Scenario: Usuario en checkout

- **WHEN** el visitante autenticado abre `/checkout`
- **THEN** ve el aviso de pago simulado antes de confirmar
- **AND** el formulario no contiene campos de número de tarjeta ni CVV reales

### Requirement: Textos legales y de demo

El Footer SHALL incluir textos legales adaptados al demo (enlaces/políticas que aclaran que es una demostración, que no hay ventas reales, que los precios son demostrativos y que los datos son locales) sin enlaces `href="#"` muertos; los enlaces legales SHALL mostrar la información correspondiente en una vista o en el mismo footer sin errores 404.

#### Scenario: Enlaces legales funcionales

- **WHEN** el visitante hace clic en un enlace legal del footer
- **THEN** se muestra el texto legal correspondiente en español con el estilo del template
- **AND** puede cerrarlo o volver sin perder la página actual
