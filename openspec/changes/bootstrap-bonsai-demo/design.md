# Design

## Context

- **Estado de partida:** proyecto greenfield en `bonsai-demo/` (carpeta nueva, repo git propio y `openspec/` inicializado). El plan rector es `docs/plan-bonsai-demo.md`; este cambio implementa solo su **Fase 0 (fundaciones)**. Ver `proposal.md` para la motivación.
- **Template de referencia (solo lectura):** `../realestate/realestate/` contiene `index.html` (3.846 líneas), `css/styles.css` (~10.295 líneas), `css/bootstrap.min.css`, `css/animate.css`, `css/swiper-bundle.min.css`, `fonts/` (incluye `fonts.css` con fuentes remotas de Google Fonts e `icomoon` con `font-icons.css`) e `images/`.
- **Hallazgos del template que condicionan el port:**
  - `css/styles.css` resuelve imágenes con rutas relativas del tipo `url("../images/...")` y `fonts/font-icons.css` resuelve `../fonts/icomoon.*`; la estructura relativa `css/`, `fonts/`, `images/` debe conservarse para no reescribir el CSS.
  - `css/styles.css` contiene una referencia huérfana `url(../../assets/images/section/bg-icon.jpg)` que no existe en el template.
  - El logo original (`images/logo/logo@2x.png`, `logo-footer@2x.png`) es la marca Homzen en PNG; el shell necesita mostrar la marca del demo ("Bonsái & Raíz") desde settings.
  - El template carga jQuery, Bootstrap JS, `plugin.js`, `shortcodes.js`, `main.js`, `carousel.js` y `rangle-slider.js`; nada de eso se porta en este cambio.
- **Entorno observado:** Node `v24.19.0`, npm `11.17.0`, pnpm `12.21.0`. No hay Vercel CLI instalado ni sesión de Vercel verificada (el deploy de preview se hará con `npx vercel` o desde el dashboard cuando haya credenciales).
- **Restricciones:** runtime limitado a `react`, `react-dom`, `react-router`; cero librerías de UI/CSS/estado/wrappers de IndexedDB; el template original no se modifica.

## Goals / Non-Goals

**Goals**

- Walking skeleton ejecutable y desplegable: SPA React + Vite + TS + Router con el tema Homzen cargado sin 404 y sin scripts jQuery/Bootstrap.
- Capa IndexedDB nativa `bonsai-store` v1 con el esquema completo del modelo, seed versionado e idempotente (30 productos), y repositorios para productos, categorías y settings.
- Home esqueleto con tarjetas `homeya-box` reales leyendo del seed; Header/Footer con clases originales y marca configurable; 404 estilizada; aviso si IndexedDB no está disponible.
- `vercel.json` con rewrites SPA y caché de assets; build reproducible.

**Non-Goals**

- Catálogo con filtros/orden y query params, detalle de producto, carrito, favoritos, checkout, pedidos, autenticación, admin, guías de cuidado y formularios (fases siguientes).
- Port completo de la Home (hero slider, tabs, testimonios, equipo, blog, partners) y de sus comportamientos (menú móvil, modales, contadores, parallax, switchers).
- Self-hosting de fuentes, optimización WebP, SEO/OG, PWA, tests E2E automatizados y panel de accesibilidad completo.

## Decisions

### D1. Stack y router

- **Decisión:** React 19 + Vite + TypeScript + `react-router` (`BrowserRouter`). Scripts npm: `dev`, `build` (`tsc -b && vite build`), `preview`, `typecheck` (`tsc --noEmit`).
- **Por qué:** es una app con estado de cliente intensivo sobre IndexedDB; Vite da arranque y build estático simples; React Router habilita las rutas de las fases siguientes y el rewrite SPA de Vercel.
- **Alternativas:** Astro + React islas (mejor SEO, innecesario para el demo y más fricción para carrito/cuenta/admin); Angular (más boilerplate para un sitio público de marketing); router propio (evitable, no aporta).

### D2. Tema original como assets estáticos en `public/theme/`

- **Decisión:** copiar `css/`, `fonts/` e `images/` del template a `public/theme/` conservando la estructura relativa (`public/theme/css/`, `public/theme/fonts/`, `public/theme/images/`), y enlazar en `index.html` las hojas en el mismo orden del original: `fonts/fonts.css`, `fonts/font-icons.css`, `css/bootstrap.min.css`, `css/swiper-bundle.min.css` (si se conserva el CSS base), `css/animate.css`, `css/styles.css` apuntando a `/theme/...`. Favicon desde `/theme/images/logo/favicon.png`.
- **Por qué:** los `url(...)` relativos del CSS siguen resolviendo sin editar 10.000 líneas; el CSS no pasa por el pipeline de Vite (se sirve tal cual, máxima fidelidad); las imágenes del set inicial de bonsáis viven aparte en `public/images/bonsai/`.
- **Alternativas:** importar el CSS desde `src/` y dejar que Vite reescriba URLs (riesgo de romper rutas relativas y de procesar/minificar CSS masivo); inyectar overrides de estilo (no necesarios para Fase 0).
- **Notas:** `fonts/fonts.css` sigue dependiendo de Google Fonts remoto; se acepta para el demo y se documenta como riesgo. El logo Homzen no se usa en el Header: se renderiza un wordmark textual con el nombre de `settings.name` usando las clases `.logo`/`.logo-box` del template; el favicon original se conserva.

### D3. Capa IndexedDB nativa

- **Decisión:** un módulo `src/db/` con helpers propios (`openDb`, `requestToPromise`, `txDone`, transacción `runTx`), sin wrapper externo. Base `bonsai-store`, versión `1`.
- **Esquema (se crea completo en Fase 0, aunque varios stores queden vacíos):**

| Store | keyPath | Índices |
|---|---|---|
| `products` | `id` | `slug` (único), `categoryId`, `priceCents`, `difficulty`, `featured` (`0`/`1`; IndexedDB no indexa booleanos) |
| `categories` | `id` | `slug` (único) |
| `users` | `id` | `email` (único) |
| `cartItems` | `id` (`${ownerId}:${productId}`) | `ownerId` |
| `favorites` | `id` (`${ownerId}:${productId}`) | `ownerId` |
| `orders` | `id` | `ownerId`, `createdAt` |
| `reviews` | `id` | `productId` |
| `articles` | `id` | `slug` (único), `publishedAt` |
| `coupons` | `code` | — |
| `leads` | `id` | — |
| `meta` | `key` | — |

- **Tipos dominio (`src/types.ts`):** `Product` con `id`, `slug`, `name`, `species`, `categoryId`, `priceCents` (entero), `compareAtCents?`, `stock`, `badges`, `difficulty` (`'principiante' | 'intermedio' | 'avanzado'`), `ageYears`, `heightCm`, `pot`, `description`, `images: string[]`, `care?`, `featured: 0 | 1`, `rating?`, `createdAt`; `Category` con `id`, `slug`, `name`, `description`, `image`, `order`; `Settings` con `name`, `locale: 'es'`, `currency: 'USD'`.
- **Repositorios (Fase 0):** `productsRepository` (`list`, `getBySlug`), `categoriesRepository` (`list`), `metaRepository` (`get`, `set`, `getSettings`). En fases siguientes se agregan los repositorios de carrito, pedidos, auth, admin, etc. sin cambiar el esquema v1.
- **Detección de disponibilidad:** `isIndexedDbAvailable()` + try/catch en `openDb`; si falla, la UI muestra un banner/aviso en español y no queda en loading.

### D4. Seed versionado

- **Decisión:** JSON/TS en `src/seed/` (`products.json`, `categories.json`, `settings.json`, `index.ts`) con `SEED_VERSION` constante (`'2026-12-24.2'`). Al iniciar: abrir DB → leer `meta.seedVersion` → si falta o difiere, en una transacción `readwrite` sobre `products`, `categories` y `meta`, hacer `put` de los registros del seed (por `id`) y guardar `meta.seedVersion`, `meta.settings` (solo si no existe o si se fuerza por cambio de seed) y `meta.orderCounter = 0` si falta. Si coincide, no se escribe nada.
- **Contenido:** 5 categorías (`interior`, `exterior`, `shohin`, `cascada`, `bosque`) y 30 productos bonsái (6 por categoría) con especies, edades, alturas, dificultad, pot, descripción, cuidados, badges, stock, precios variados en centavos USD (135–490 USD), 12 destacados y referencias a `/images/bonsai/<slug>.jpg`; settings con `name: "Bonsái & Raíz"`, `locale: "es"`, `currency: "USD"`. Los 6 productos originales conservan `id` y `slug` para no invalidar datos de usuario.
- **Por qué:** permite que las fases siguientes agreguen stores/seed sin migraciones destructivas; la UI depende de datos reales desde el día 1.

### D5. Shell de UI y componentes

- **Estructura:** `src/main.tsx` monta `<BrowserRouter><App /></BrowserRouter>`; `App` define `StoreProvider` (carga seed + settings + productos/categorías vía repositorios, estados `loading | ready | error`) y las rutas `/` → `HomePage`, `*` → `NotFoundPage`, ambas dentro de `StorefrontLayout`.
- **Componentes:** `Header` (subset fiel del `main-header` original; marca wordmark desde settings), `Footer` (subset del `footer` original), `BonsaiCard` (markup `homeya-box` del template con imagen, nombre, especie/edad, badges, categoría, meta y precio formateado con `Intl.NumberFormat('es', { style: 'currency', currency: 'USD' })`), `NotFound` (mensaje en español + link a `/`).
- **Interacción:** sin jQuery ni Bootstrap JS; lo mínimo interactivo del shell (links internos con `<Link>`) es React nativo. Menú móvil, modales y animaciones quedan para Fase 1.
- **Header/Footer placeholders:** los enlaces del template a secciones aún no construidas se renderizan como anclas `#` o `button` deshabilitados visualmente equivalentes; no deben navegar a rutas inexistentes (para no chocar con la 404). En Fase 1 se cablean a las rutas reales.

### D6. Imágenes del seed

- **Decisión:** producir 30 ilustraciones editoriales de bonsái (una por producto), 1200×800 JPEG en `public/images/bonsai/<slug>.jpg`, con estilo plano coherente: fondo cálido con halo suave, maceta de cerámica con volumen y sombra de contacto, tronco continuo con corteza, ramas conectadas y masas de follaje con hojas/agujas/flores/bayas según especie (interior, exterior, shohin, cascada y bosque). Se generan de forma determinista con `scripts/generate_bonsai_images.py` (Python + Pillow, versionado en el repo, con soporte `--only`, `--out` y seed por producto). Los nombres de archivo quedan referenciados desde el seed; los `alt` usan el nombre del producto.
- **Por qué no IA en esta fase:** los intentos de generación de imágenes con IA fallaron con `Invalid credential` en este entorno; la ilustración procedural versionada es reproducible, offline y mantenible. El script corrige los defectos detectados en el primer set (trazos a media escala desconectados del tronco/maceta, halos oscuros en el fondo, arcos de cascada fuera de la maceta, siluetas de copa demasiado circulares).
- **Alternativa:** usar las fotos de inmuebles del template (rompe la temática), hotlinking externo (no portable/offline) o fotos generadas por IA (bloqueadas por credenciales); los archivos pueden sustituirse por fotos reales manteniendo los mismos paths y proporciones 3:2.

### D7. Vercel

- **Decisión:** `vercel.json` en la raíz de `bonsai-demo/`:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/index.html",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }]
    }
  ]
}
```

- **Por qué:** patrón oficial de Vercel para Vite SPA; los rewrites solo aplican cuando no existe un archivo o función con el path solicitado, por lo que `/theme/*`, `/images/*` y `/assets/*` se sirven como estáticos y las rutas desconocidas caen a `index.html`. Root Directory del proyecto Vercel: raíz de `bonsai-demo/`.
- **Deploy:** verificación local con `npm run build` y `npm run preview`; preview en Vercel mediante `npx vercel` o dashboard cuando exista sesión/token. Si no hay credenciales al momento del apply, se deja el proyecto listo y documentado y el deploy queda como tarea pendiente explícita.

### D8. Verificación de la Fase 0

- `npm run typecheck` y `npm run build` sin errores.
- `npm run preview` + inspección en navegador (Firefox DevTools): tema aplicado (fuentes/estilos/iconos), sin requests 404 de `/theme/*` ni `/images/bonsai/*`, sin scripts jQuery/Bootstrap, `bonsai-store` v1 con los 11 stores, seed presente (30 productos, 5 categorías) y sin duplicados tras recargar, Home con las 30 tarjetas y sus imágenes cargadas, ruta desconocida muestra 404 estilizada, aviso con IndexedDB bloqueado y botón "Reintentar" operativo.
- `openspec validate bootstrap-bonsai-demo` sin errores.
- No se agregan frameworks de test en esta fase; Playwright entra en Fase 5 según el plan.

## Risks / Trade-offs

- **Rutas relativas del CSS** → se mitiga copiando `css/`, `fonts/` e `images/` juntos a `public/theme/` y verificando Network sin 404. La referencia huérfana `../../assets/images/section/bg-icon.jpg` del CSS original no se usa en el shell; si apareciera un 404 por esa regla, se documenta y se corrige en Fase 1 (no editar el CSS en Fase 0 salvo necesidad).
- **Fuentes remotas (Google Fonts) en `fonts/fonts.css`** → dependencia de red para la tipografía exacta; aceptable para demo. Mitigación futura: self-host de los `.woff2` (fuera de alcance Fase 0).
- **Logo Homzen vs marca del demo** → se reemplaza por wordmark textual desde settings para cumplir la marca; el estilo del header se conserva vía clases originales. El favicon sigue siendo el del template.
- **Deploy sin credenciales de Vercel** → el preview puede quedar bloqueado; se valida con `vercel.json` + `npm run preview` y el deploy queda listado como tarea con requisito de autenticación.
- **Imágenes de producto** → al no poder usar generación por IA (credencial inválida), se usan ilustraciones procedurales coherentes; mitigación: script generador versionado, mismos paths y proporciones reemplazables por fotos reales en cualquier fase.
- **Copiar todo `images/` del template** → suma ~5 MB de assets de inmuebles que el shell no usa; se acepta en Fase 0 para garantizar que cualquier `url()` del CSS resuelva; en Fase 1 se puede recortar a lo referenciado.
- **IndexedDB bloqueado (modo privado/permisos)** → se cubre con el aviso de la spec; el demo no funciona sin almacenamiento local por diseño.
- **SPA y SEO** → irrelevante para la pieza demo; el sitio público futuro podrá usar Astro/SSR.

## Migration Plan

Greenfield: no hay datos ni usuarios que migrar. Orden de implementación: scaffold + tema → capa IndexedDB + seed → shell/rutas → imágenes → `vercel.json` y verificación → deploy de preview. Rollback: al ser una carpeta nueva sin impacto en `../realestate/realestate/`, se puede descartar el cambio sin afectar al template.

## Open Questions

Ninguna que cambie specs, enfoque o desglose de tareas. La disponibilidad de credenciales de Vercel se resolverá operativamente durante el apply (si faltan, se reporta y se deja la tarea de deploy explícitamente pendiente).
