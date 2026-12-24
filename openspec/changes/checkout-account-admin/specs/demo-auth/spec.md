# Spec Delta

## Purpose

Definir la autenticación demo local del e-commerce de bonsáis: registro y login con hash en el cliente, sesión persistente, roles y protección de rutas, dejando explícito que no constituye seguridad real.

## ADDED Requirements

### Requirement: Registro demo con hash seguro en cliente

La ruta `/entrar` SHALL permitir crear una cuenta con nombre, email y contraseña (mínimo 8 caracteres) validando email único en el índice `email` de `users`. La contraseña SHALL derivarse con PBKDF2 (SHA-256, salt aleatorio por usuario, al menos 100.000 iteraciones) vía Web Crypto API y almacenarse en `users` como `passHash` + `salt`; la contraseña en claro SHALL NOT persistirse ni registrarse en consola.

#### Scenario: Registro exitoso

- **WHEN** el visitante completa el formulario de registro con un email nuevo y una contraseña válida
- **THEN** se crea un registro en `users` con rol `customer`, `passHash` y `salt`
- **AND** la sesión queda iniciada y el header muestra el nombre del usuario
- **AND** el carrito y favoritos de invitado se fusionan con los del nuevo usuario

#### Scenario: Email duplicado o contraseña corta

- **WHEN** se intenta registrar un email ya existente o una contraseña de menos de 8 caracteres
- **THEN** la operación se rechaza con un mensaje en español junto al formulario
- **AND** no se crea ningún registro nuevo en `users`

### Requirement: Login, logout y sesión persistente

El login SHALL verificar la contraseña derivando el hash con el `salt` del usuario y comparándola con `passHash`. La sesión SHALL persistirse en `meta` (clave `session` con `userId`) y restaurarse al recargar; el logout SHALL eliminarla sin borrar datos del usuario.

#### Scenario: Login correcto y recarga

- **WHEN** un usuario registrado inicia sesión con sus credenciales y recarga la página
- **THEN** la sesión sigue activa y `/cuenta` muestra su perfil
- **AND** el header ofrece la opción de cerrar sesión

#### Scenario: Credenciales inválidas

- **WHEN** el visitante ingresa un email inexistente o una contraseña incorrecta
- **THEN** se muestra un error genérico en español sin revelar si el email existe
- **AND** no se inicia sesión

#### Scenario: Logout

- **WHEN** el usuario pulsa “Cerrar sesión”
- **THEN** la sesión desaparece de `meta`
- **AND** al intentar abrir `/cuenta` o `/admin` se redirige a `/entrar?next=...`

### Requirement: Rutas protegidas y roles

`/cuenta` SHALL requerir sesión activa y `/admin` SHALL requerir sesión con rol `admin`. Sin sesión, la aplicación SHALL redirigir a `/entrar?next=<ruta-original>` y tras el login volver a la ruta solicitada. Un usuario `customer` que intente abrir `/admin` SHALL ver un mensaje de acceso denegado estilizado, sin datos administrativos.

#### Scenario: Acceso sin sesión a cuenta

- **WHEN** un visitante sin sesión abre `/cuenta`
- **THEN** es redirigido a `/entrar?next=/cuenta`
- **AND** al iniciar sesión vuelve a `/cuenta`

#### Scenario: Cliente intenta abrir admin

- **WHEN** un usuario con rol `customer` abre `/admin`
- **THEN** la aplicación muestra “No tienes permisos para acceder a esta sección”
- **AND** no se renderiza el panel ni se modifican datos

### Requirement: Usuarios demo sembrados

El seed SHALL incluir un usuario administrador demo y un usuario cliente demo con email, rol y contraseña conocida documentada en el README; la contraseña SHALL almacenarse con el mismo esquema de hash/salt que el registro real. La UI SHALL indicar que el login es local/demostrativo y no constituye seguridad real.

#### Scenario: Login con credenciales demo

- **WHEN** el visitante usa las credenciales admin documentadas en `/entrar`
- **THEN** la sesión se inicia con rol `admin` y `/admin` es accesible
- **AND** el README contiene las credenciales actualizadas
