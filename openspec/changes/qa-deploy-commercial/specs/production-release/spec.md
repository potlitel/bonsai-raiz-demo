# Spec Delta

## Purpose

Definir la publicación en producción del demo en Vercel, las verificaciones del hosting estático (rewrites, caché, assets) y la documentación comercial final.

## ADDED Requirements

### Requirement: Proyecto Vercel con previews y producción

El repositorio SHALL desplegarse en Vercel con Root Directory en la raíz de `bonsai-demo/`, build `npm run build` y salida `dist`, habilitando preview deployments por rama/PR y producción desde `main`. Si el apply no dispone de credenciales de Vercel, la configuración y los comandos exactos SHALL quedar documentados y la tarea marcada como bloqueada explícitamente, sin simular un despliegue.

#### Scenario: Preview por rama

- **WHEN** se publica una rama distinta de `main`
- **THEN** Vercel genera una URL de preview con el build de esa rama
- **AND** la URL de preview carga la Home con el tema y los datos del seed

#### Scenario: Deploy de producción

- **WHEN** se publica `main` en Vercel
- **THEN** el despliegue termina en estado Ready y devuelve una URL pública de producción
- **AND** la URL queda registrada en el README

### Requirement: Verificación de hosting en producción

Sobre la URL pública de producción SHALL verificarse: `GET /ruta-profunda-inexistente` devuelve 200 con el HTML de `index.html`; `GET /theme/css/styles.css` devuelve 200 con content-type `text/css`; un asset de `/assets/` devuelve 200 con `Cache-Control` que incluye `max-age=31536000` e `immutable`; `/index.html` o `/` no se sirve con `immutable`; y las imágenes de `/images/bonsai/*` devuelven 200. La evidencia (comandos y salida resumida) SHALL quedar en `docs/qa-report.md`.

#### Scenario: Ruta profunda en producción

- **WHEN** se ejecuta `curl -I https://<produccion>/producto/ficus-retusa`
- **THEN** la respuesta es 200 y el cuerpo corresponde a `index.html`
- **AND** en el navegador la SPA renderiza la ficha del producto

#### Scenario: Cabeceras de caché

- **WHEN** se inspeccionan las cabeceras de un bundle JS de `/assets/` y de `/index.html`
- **THEN** el bundle incluye `Cache-Control: public, max-age=31536000, immutable`
- **AND** `index.html` no incluye `immutable` ni una vigencia de un año

### Requirement: Documentación final y guion comercial

El proyecto SHALL incluir `README.md` actualizado con requisitos, comandos, estructura, alcance implementado, credenciales demo, limitaciones (datos por navegador, pagos simulados, login no seguro), cómo resetear IndexedDB y cómo desplegar; y `docs/guion-demo.md` con un recorrido paso a paso para presentar el demo a un cliente, cubriendo Home, catálogo, detalle, carrito, login/registro, checkout, pedido, cuenta, admin, export/import, guías y responsive.

#### Scenario: Guion ejecutable

- **WHEN** una persona sigue `docs/guion-demo.md` sobre la URL de producción con un navegador limpio
- **THEN** completa el recorrido sin pasos faltantes ni enlaces rotos
- **AND** las credenciales demo del guion coinciden con las del README y el seed

#### Scenario: README reproducible

- **WHEN** una persona clona el repositorio en una máquina con Node 20+ y sigue los comandos del README
- **THEN** instala, compila, ejecuta preview y corre las pruebas E2E según lo documentado
- **AND** no requiere variables de entorno obligatorias para funcionar localmente
