# Spec Delta

## Purpose

Definir el empaquetado y la publicación estática de la SPA en Vercel: un build reproducible de Vite sin funciones serverless, rewrites que permiten abrir o recargar cualquier ruta profunda y políticas de caché correctas para assets con hash e `index.html`.

## ADDED Requirements

### Requirement: Build estático reproducible

El proyecto SHALL compilarse con `npm run build` generando `dist/index.html` y assets estáticos con hash de contenido, sin requerir variables de entorno ni funciones serverless. `npm run preview` SHALL servir el build resultante para verificación local.

#### Scenario: Compilación de producción

- **WHEN** se ejecuta `npm run build` en `bonsai-demo/` sin variables de entorno
- **THEN** el comando termina con código 0 y genera `dist/index.html`
- **AND** `dist/assets/` contiene los bundles JS y CSS con nombre hasheado
- **AND** el build no incluye `jquery`, `bootstrap.min.js` ni los scripts del template

#### Scenario: Verificación local del build

- **WHEN** se ejecuta `npm run preview` y se abre la URL local servida
- **THEN** la aplicación carga con el tema original y muestra los productos del seed

### Requirement: Rewrites SPA en Vercel

La carpeta `bonsai-demo/` SHALL incluir un `vercel.json` que reescriba las rutas del cliente a `/index.html`, de modo que abrir o recargar directamente una ruta distinta a `/` devuelva `index.html` con estado 200 y la SPA resuelva la vista correspondiente en lugar de un 404 del hosting. Los archivos estáticos existentes en `dist/` SHALL seguir sirviéndose como tales.

#### Scenario: Recarga directa de una ruta profunda

- **WHEN** el despliegue de preview o producción recibe una solicitud GET a `/ruta-que-no-existe`
- **THEN** responde con estado 200 y el HTML de `index.html`
- **AND** la SPA renderiza la vista 404 estilizada con un enlace a `/`

#### Scenario: Assets estáticos

- **WHEN** la aplicación desplegada solicita un archivo existente como `/theme/css/styles.css` o un bundle de `/assets/`
- **THEN** el servidor devuelve el archivo correspondiente con su content-type
- **AND** no devuelve `index.html` en su lugar

### Requirement: Política de caché de assets e index

`vercel.json` SHALL aplicar caché larga e inmutable a los assets con hash bajo `/assets/*` y SHALL evitar que `index.html` quede cacheado con la misma vida útil, para que un nuevo despliegue sea visible de inmediato.

#### Scenario: Cabeceras de un bundle hasheado

- **WHEN** se inspeccionan las cabeceras de respuesta de un archivo bajo `/assets/`
- **THEN** incluyen `Cache-Control` con `max-age=31536000` e `immutable`

#### Scenario: Cabeceras del documento principal

- **WHEN** se inspeccionan las cabeceras de respuesta de `/` o `/index.html`
- **THEN** `Cache-Control` no incluye `immutable` ni una vigencia de un año
- **AND** el documento se sirve como `text/html`

### Requirement: Proyecto Vercel listo para preview

El repositorio SHALL quedar configurado para que un proyecto de Vercel con Root Directory en la raíz de `bonsai-demo/` construya y publique el preview sin ajustes manuales adicionales.

#### Scenario: Despliegue de preview

- **WHEN** se despliega el proyecto en Vercel con Root Directory `bonsai-demo/`
- **THEN** el build se ejecuta con `npm run build` y publica `dist/`
- **AND** la URL de preview resultante carga la Home con el tema original y los productos del seed
