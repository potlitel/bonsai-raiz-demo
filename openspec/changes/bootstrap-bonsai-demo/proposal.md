# Proposal

## Why

El template Homzen es una base visual valiosa pero está atado a una página HTML estática con jQuery y sin datos persistidos. Para convertirlo en una pieza demostrativa comercializable se necesita una base técnica que demuestre, con el mínimo riesgo, que la identidad visual original sobrevive en una SPA moderna y que los datos pueden persistir localmente en el navegador sin backend.

Esta primera etapa (Fase 0 del plan `docs/plan-bonsai-demo.md`) establece ese "walking skeleton": una SPA React con el tema original cargado, una capa IndexedDB operativa con seed versionado y un despliegue estático en Vercel con soporte de rutas profundas. Sobre esta base se construirán después el catálogo, el carrito, el checkout demo y el panel local.

## What Changes

- Crear el proyecto nuevo e independiente en la carpeta `bonsai-demo/` (repo git propio, `openspec/` y `docs/plan-bonsai-demo.md`), sin modificar el template de referencia en `../realestate/realestate/`.
- Crear la SPA con Vite + React 19 + TypeScript + React Router.
- Copiar el tema original del template (CSS, fuentes, iconos e imágenes) a `public/theme/` conservando la estructura relativa para que los `url(...)` originales sigan resolviendo, y enlazarlo desde `index.html` (incluido favicon).
- Implementar la capa de datos local con IndexedDB nativo: base `bonsai-store` versión 1 con todos los stores del modelo, helpers de promisificación/transacciones, repositorios de `products`, `categories` y `meta`, y detección de disponibilidad de IndexedDB.
- Incorporar un seed JSON versionado y amplio (30 productos bonsái, 6 por cada una de las 5 categorías, y settings de "Bonsái & Raíz") con carga idempotente al primer arranque; precios en centavos de USD y textos en español.
- Producir un set inicial de 30 imágenes de bonsáis (una por producto y reutilizadas en las categorías) en `public/images/bonsai/`.
- Implementar el shell inicial de la tienda: layout con Header y Footer basados en el markup/clases del template, Home esqueleto con las primeras tarjetas `homeya-box` leyendo el seed desde IndexedDB, y vista 404 estilizada. Sin jQuery ni Bootstrap JS.
- Configurar `vercel.json` con rewrite SPA y headers de caché para assets, y verificar el despliegue de preview.
- **Fuera de alcance de este cambio**: catálogo completo con filtros/orden, detalle de producto, carrito, favoritos, checkout, pedidos, autenticación, admin local, guías de cuidado y animaciones/port completo de la Home (pertenecen a las fases siguientes).

## Capabilities

### New Capabilities

- `local-data-store`: persistencia local en IndexedDB con esquema versionado `bonsai-store`, seed idempotente, repositorios de lectura/escritura y aviso cuando IndexedDB no está disponible.
- `storefront-shell`: shell SPA con la identidad visual del template Homzen (CSS, fuentes e iconos originales), rutas iniciales, Home esqueleto alimentada por el seed y 404 estilizada.
- `static-spa-hosting`: build estático de Vite y comportamiento de ruta SPA en Vercel (rewrites de rutas profundas a `index.html` y caché de assets con hash).

### Modified Capabilities

- Ninguna. El proyecto es nuevo y no tiene specs previas (`openspec list --specs` sin resultados).

## Impact

- Nueva carpeta `bonsai-demo/` con: `package.json`, `index.html`, configuración de Vite/TypeScript, `src/` (`main.tsx`, `App.tsx`, `components/`, `pages/`, `db/`, `seed/`), `public/theme/` (copia de `css/`, `fonts/`, `images/` originales), `public/images/bonsai/`, `vercel.json`, `openspec/` y `docs/`.
- `../realestate/realestate/` se usa solo como fuente de lectura; no se modifica.
- Dependencias de runtime limitadas a `react`, `react-dom` y `react-router`; sin librerías de UI/CSS/estado/wrappers de IndexedDB.
- Despliegue estático en Vercel con Root Directory apuntando a `bonsai-demo/` (requiere autorización de la cuenta de Vercel para publicar el preview).
