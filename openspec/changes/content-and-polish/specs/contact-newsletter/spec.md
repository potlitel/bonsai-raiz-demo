# Spec Delta

## Purpose

Definir la captura demo de leads desde el newsletter del footer y el formulario de contacto, persistida en IndexedDB y con feedback en español.

## ADDED Requirements

### Requirement: Newsletter en el footer

El formulario de newsletter SHALL validar un email con formato correcto, guardar un registro en el store `leads` con `id`, `type: "newsletter"`, `email` y `createdAt`, y mostrar un mensaje de éxito en español sin recargar la página. Si el email ya existe como lead de newsletter, SHALL informar que ya está suscripto sin duplicar registros.

#### Scenario: Suscripción nueva

- **WHEN** el visitante ingresa `ana@example.com` en el newsletter y envía
- **THEN** se crea un registro en `leads` de tipo `newsletter` con ese email y fecha
- **AND** el formulario muestra un mensaje de confirmación y se limpia

#### Scenario: Email inválido

- **WHEN** el visitante envía el newsletter con un email sin formato válido
- **THEN** se muestra un error en español y no se crea ningún lead

#### Scenario: Suscripción duplicada

- **WHEN** el mismo email vuelve a enviarse
- **THEN** no se crea un segundo registro duplicado
- **AND** se informa que el email ya estaba suscripto

### Requirement: Formulario de contacto demo

La sección de contacto SHALL permitir enviar nombre, email y mensaje guardando un registro en `leads` con `type: "contact"`, validando campos obligatorios y mostrando confirmación visible. El formulario SHALL indicar que el mensaje queda registrado localmente en el navegador del demo y no se envía por correo.

#### Scenario: Enviar mensaje de contacto

- **WHEN** el visitante completa nombre, email y mensaje válidos y envía
- **THEN** se guarda el lead con tipo `contact` y los datos ingresados
- **AND** se muestra un mensaje de agradecimiento aclarando que es un demo local

#### Scenario: Campos faltantes

- **WHEN** el visitante intenta enviar el contacto sin mensaje o con email inválido
- **THEN** los campos faltantes muestran su error en español
- **AND** no se guarda ningún lead
