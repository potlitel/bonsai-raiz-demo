# greenhouse-panel Specification

## Purpose

Definir El invernadero como el espacio de administración local del e-commerce: acceso exclusivo para rol admin, aterrizaje diferenciado, salud de la tienda basada en datos reales, navegación por secciones y transparencia de demo local.

## Requirements

### Requirement: Acceso y aterrizaje del administrador

`/admin` SHALL requerir sesión con rol `admin`; un cliente autenticado SHALL ver “Acceso denegado” sin datos administrativos. Al iniciar sesión sin `next`, un admin SHALL aterrizar en `/admin` y un cliente en `/cuenta`; con `next` interno válido se respetará esa ruta. El header administrador SHALL mostrar “Invernadero” y `/cuenta` SHALL conservar la cuenta personal del admin con un CTA visible hacia `/admin`.

#### Scenario: Admin inicia sesión sin next

- **WHEN** el administrador demo inicia sesión desde `/entrar` sin parámetro `next`
- **THEN** es navegado a `/admin` y ve “El invernadero”
- **AND** el header muestra el enlace “Invernadero” hacia `/admin`

#### Scenario: Admin con next explícito

- **WHEN** el administrador abre `/entrar?next=/cuenta` e inicia sesión
- **THEN** se respeta `next` y aterriza en `/cuenta`
- **AND** en su cuenta ve el CTA “Entrar al invernadero” hacia `/admin`

#### Scenario: Cliente intenta administrar

- **WHEN** un usuario con rol `customer` abre `/admin`
- **THEN** ve la vista “Acceso denegado” con enlace a su cuenta
- **AND** no se renderizan KPIs, tablas ni acciones administrativas

#### Scenario: Cliente inicia sesión sin next

- **WHEN** un cliente inicia sesión o se registra sin parámetro `next`
- **THEN** aterriza en `/cuenta` y no ve accesos administrativos

### Requirement: Hero y salud de la tienda

`/admin` SHALL mostrar un hero “El invernadero” con saludo personalizado al admin y seis indicadores calculados con datos reales: pedidos por atender (`pendiente` + `confirmado`), ingresos en USD que excluyen pedidos `cancelado`, productos publicados sobre el total, productos publicados con stock ≤ 2, guías publicadas sobre el total y cupones activos sobre el total.

#### Scenario: KPIs con seed limpio

- **WHEN** el admin abre `/admin` en una base recién sembrada sin pedidos
- **THEN** los KPIs muestran 0 pedidos por atender, ingresos por 0,00 US$, 30 de 30 productos publicados, 8 productos con stock bajo, 3 de 3 guías publicadas y 1 de 1 cupón activo
- **AND** cada indicador incluye una etiqueta en español y no depende de datos hardcodeados

#### Scenario: Ingresos excluyen cancelados y stock refleja cambios

- **WHEN** existen un pedido pendiente de 100,00 US$ y otro cancelado de 200,00 US$, y un producto publicado baja a stock 1
- **THEN** ingresos muestra 100,00 US$ y pedidos por atender muestra 1
- **AND** el contador de stock bajo incluye ese producto actualizado

#### Scenario: Cambios editoriales se reflejan en KPIs

- **WHEN** el admin archiva un producto publicado o desactiva un cupón
- **THEN** los KPIs de productos publicados o cupones activos se actualizan al valor correspondiente
- **AND** los cambios persisten tras recargar `/admin`

### Requirement: Acciones rápidas y navegación por secciones

`/admin` SHALL ofrecer acciones rápidas “Nuevo producto”, “Nueva guía” y “Nueva categoría” que abran el editor correspondiente, y navegación por las secciones `Resumen`, `Productos`, `Categorías`, `Guías`, `Contenido`, `Cupones`, `Pedidos` y `Datos`. La sección activa SHALL reflejarse en el parámetro `seccion` de la URL y una URL con sección desconocida SHALL mostrar `Resumen`.

#### Scenario: Acción rápida abre editor

- **WHEN** el admin pulsa “Nueva guía” desde el resumen
- **THEN** se activa la sección Guías y se abre el editor de una guía nueva en estado borrador

#### Scenario: Navegación persistente por URL

- **WHEN** el admin abre `/admin?seccion=cupones` y recarga la página
- **THEN** la sección activa es Cupones y su contenido se muestra sin volver a Resumen

#### Scenario: Sección inválida

- **WHEN** el admin abre `/admin?seccion=no-existe`
- **THEN** la interfaz muestra la sección Resumen con sus KPIs y no produce errores

#### Scenario: Navegación por teclado

- **WHEN** el admin recorre las secciones con teclado y activa una con Enter o Espacio
- **THEN** la sección cambia, el foco es visible y el estado activo se anuncia con atributos accesibles

### Requirement: Transparencia de administración local

`/admin` SHALL mostrar un aviso visible que indique que la administración es local y demostrativa: los cambios se guardan solo en IndexedDB de este navegador, no existe backend multiusuario y el respaldo JSON es la vía para mover datos entre navegadores.

#### Scenario: Aviso visible en el panel

- **WHEN** el admin abre cualquier sección de `/admin`
- **THEN** ve el aviso de administración local con referencia a IndexedDB y al respaldo JSON
- **AND** el texto no afirma que los cambios se sincronicen con un servidor

### Requirement: Estados de carga, vacío y error del panel

Cada sección administrativa SHALL manejar estados de carga, listas vacías y errores de almacenamiento con mensajes en español, roles accesibles (`status`/`alert`) y acciones útiles como reintentar o limpiar filtros, sin dejar la pantalla en blanco.

#### Scenario: Filtro sin resultados en productos

- **WHEN** el admin busca en Productos un texto que no coincide con ningún producto
- **THEN** se muestra un estado vacío en español con opción de limpiar filtros
- **AND** la tabla no aparece rota ni con encabezados duplicados

#### Scenario: Error de almacenamiento

- **WHEN** falla la lectura administrativa de IndexedDB
- **THEN** la sección muestra un mensaje de error con botón para reintentar
- **AND** la consola no expone errores no controlados por la aplicación

### Requirement: Presentación responsive y accesible del invernadero

El panel SHALL usar la estética premium botánica coherente con el tema y `/cuenta`, con estilos aditivos que no alteren clases existentes del template, sin desbordamiento horizontal en 360, 768 y 1440 px. Modales y editores SHALL cerrarse con Escape, contener el foco y devolverlo al disparador; las animaciones SHALL respetar `prefers-reduced-motion`.

#### Scenario: Layout en móvil y escritorio

- **WHEN** el admin recorre las secciones a 360, 768 y 1440 px
- **THEN** `scrollWidth` no supera el ancho visible y las tablas se desplazan dentro de su contenedor
- **AND** header, hero y KPIs mantienen contraste y jerarquía legibles

#### Scenario: Modal accesible

- **WHEN** el admin abre un editor modal y pulsa Escape
- **THEN** el modal se cierra y el foco vuelve al botón que lo abrió
- **AND** Tab y Shift+Tab no salen del modal mientras está abierto

#### Scenario: Movimiento reducido

- **WHEN** el navegador tiene `prefers-reduced-motion: reduce`
- **THEN** las animaciones decorativas del invernadero no se reproducen y el contenido sigue operativo
