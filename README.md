# Bonsái & Raíz — demo de tienda de bonsáis

Tienda demostrativa de bonsáis construida sobre el tema visual **Homzen** (copia fiel de estilos y markup), con datos 100 % locales en IndexedDB y sin backend. Este repositorio implementa la **Fase 0 (fundaciones)** del plan `docs/plan-bonsai-demo.md`; las fases 1–5 se agregan con los cambios OpenSpec de `openspec/changes/`.

**Estado actual:** Fases 0–3 implementadas (fundaciones, home, catálogo/detalle/carrito y `checkout-account-admin`: cuenta demo, checkout simulado, pedidos y panel admin local). Las tareas 6.4 y 6.5 (deploy en Vercel) quedan postergadas al cierre de la Fase 5. El siguiente cambio a aplicar es `content-and-polish` (Fase 4).

## Requisitos

- Node.js 20 o superior (probado con Node 24)
- npm 10 o superior
- Navegador moderno con IndexedDB (el demo no funciona sin almacenamiento local disponible)

## Comandos

```bash
npm install
npm run dev        # desarrollo en http://localhost:5173
npm run typecheck  # TypeScript sin emitir
npm run build      # tsc --noEmit + vite build -> dist/
npm run preview    # sirve el build de dist/ (http://localhost:4173)
```

## Stack

- React 19 + React Router (SPA, `BrowserRouter`)
- Vite + TypeScript
- IndexedDB nativa (`bonsai-store`, versión 1) sin wrappers
- Tema Homzen servido como assets estáticos desde `public/theme/` (`css/`, `fonts/`, `images/`), en el mismo orden de hojas que el template original
- Cero jQuery, Bootstrap JS, WOW.js, nice-select o librerías de UI/estado

## Estructura

```
bonsai-demo/
├── index.html              # enlaza las hojas del tema y el módulo src/main.tsx
├── public/
│   ├── theme/              # copia fiel del tema Homzen (css, fonts, images)
│   └── images/bonsai/      # 30 ilustraciones del seed (6 por categoría)
├── scripts/
│   └── generate_bonsai_images.py  # generador determinista de las 30 imágenes (Python + Pillow)
├── src/
│   ├── components/         # Header, Footer, BonsaiCard, StorefrontLayout
│   ├── pages/              # HomePage, NotFoundPage
│   ├── db/                 # database.ts (openDb, helpers), seed.ts, repositories.ts
│   ├── seed/               # JSON versionado + SEED_VERSION
│   ├── state/              # StoreProvider / useStore
│   ├── styles/app.css      # estilos mínimos aditivos
│   ├── lib/format.ts       # formato de moneda USD
│   ├── types.ts            # tipos de dominio
│   ├── App.tsx             # rutas / y *
│   └── main.tsx
├── docs/                   # plan, reporte de Fase 0
├── openspec/               # specs y cambios (SDD)
└── vercel.json             # rewrite SPA + caché de assets
```

## Datos locales y seed

- Base IndexedDB: `bonsai-store` v1 con 11 object stores: `products`, `categories`, `users`, `cartItems`, `favorites`, `orders`, `reviews`, `articles`, `coupons`, `leads`, `meta`.
- Al primer arranque, `seedIfNeeded` escribe en una única transacción `readwrite` las **5 categorías**, los **30 productos** (6 por categoría, 12 destacados, precios en centavos), `meta.settings`, `meta.orderCounter = 0` y `meta.seedVersion = '2026-12-24.2'`.
- El seed es idempotente: recargar no duplica registros. Si se cambia `SEED_VERSION` en `src/seed/index.ts`, se re-sincronizan los registros del seed sin borrar datos de usuario con otros `id`.
- Todos los importes se guardan en **centavos** (`priceCents`) y se formatean con `Intl.NumberFormat('es', { style: 'currency', currency: 'USD' })`.

### Imágenes del seed

Las 30 imágenes de `public/images/bonsai/<slug>.jpg` (1200×800 JPEG) se generan con `scripts/generate_bonsai_images.py`. El script es determinista (seed por producto) y acepta `--only` y `--out`:

```bash
python3 scripts/generate_bonsai_images.py            # regenera las 30
python3 scripts/generate_bonsai_images.py --only ficus-retusa
```

Requiere Python 3 y Pillow. Los paths se pueden reemplazar por fotos reales manteniendo los mismos nombres y proporción 3:2.

### Resetear IndexedDB

En DevTools → Consola:

```js
indexedDB.deleteDatabase('bonsai-store');
location.reload();
```

O en Firefox: Almacenamiento → IndexedDB → `bonsai-store` → eliminar y recargar.

### Simular IndexedDB no disponible

```js
Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true });
```

Al recargar (o ejecutar en consola tras borrar la propiedad) la app muestra el aviso en español con botón “Reintentar”.

## Cuenta demo, checkout y admin (Fase 3)

- **Entrar / registrarse:** `/entrar` (tabs «Iniciar sesión» / «Registro»). El login es **local y demostrativo**: verifica la contraseña con PBKDF2-SHA-256 (Web Crypto) contra el hash guardado en IndexedDB y persiste la sesión en `meta.session`. No hay servidor, recuperación de contraseña ni seguridad real; `crypto.subtle` requiere HTTPS o `http://localhost`.
- **Cuentas demo sembradas:**

  | Rol | Email | Contraseña |
  | --- | --- | --- |
  | Administrador | `admin@bonsai.local` | `Admin1234!` |
  | Cliente | `cliente@bonsai.local` | `Cliente1234!` |

- **Rutas protegidas:** `/cuenta`, `/checkout` y `/pedido/:id` requieren sesión (sin sesión redirigen a `/entrar?next=...` y vuelven tras el login). `/admin` requiere rol admin; un cliente ve «Acceso denegado». Al iniciar sesión, el carrito y los favoritos de invitado se fusionan con los de la cuenta (con tope de stock).
- **Checkout simulado:** `/checkout` pide contacto, dirección y método de envío (**estándar 15,00 USD** / **exprés 30,00 USD**). El **cupón demo `BONSAI10`** descuenta el 10%. No se piden datos de tarjeta: el pago es simulado. Al confirmar se crea el pedido `BNS-XXXX` de forma atómica (valida y descuenta stock, guarda snapshot, vacía el carrito); la confirmación queda en `/pedido/BNS-XXXX` con botones para compartir el resumen por WhatsApp o email.
- **Mi cuenta:** `/cuenta` muestra perfil, favoritos e historial de pedidos con estado.
- **Panel admin:** `/admin` (solo admin) con tabs **Productos** (CRUD con validación de slug/precio/stock/categoría), **Pedidos** (cambiar estado; cancelar repone el stock y es terminal) y **Datos** («Restablecer datos demo» conservando usuarios y pedidos, y exportar/importar un respaldo JSON completo con validación; la sesión no viaja en el archivo).
- **Limitaciones:** todo vive en el IndexedDB de **este navegador**: borrar datos del navegador, usar otro navegador/dispositivo o abrir en modo privado pierde cuentas, pedidos y carrito. Para volver al estado inicial: botón «Restablecer datos demo» en `/admin` → Datos, o eliminar la base (ver «Resetear IndexedDB» arriba) y recargar.

## Alcance de la Fase 0

Incluido:

- Shell SPA con tema Homzen cargado sin 404 y sin scripts prohibidos
- Capa IndexedDB con esquema completo, seed versionado (30 productos y 5 categorías) y repositorios de productos/categorías/settings
- Header, Footer, Home con grilla de tarjetas `homeya-box` (30 productos del seed), 404 estilizada
- Menú móvil básico (abre/cierra por botón, backdrop y enlace a Inicio)
- Aviso con botón “Reintentar” si IndexedDB no está disponible
- 30 imágenes de bonsáis para el seed y su script generador
- `vercel.json` y documentación

Pendiente o fuera de alcance (fases siguientes):

- Deploy en Vercel: tareas 6.4 y 6.5, postergadas al cierre de la Fase 5
- Fase 1 (`port-home-theme`): Home completa espejo (hero, tabs, sliders, testimonios, equipo, guías, partners), Swiper vendor, comportamientos nativos (preloader, header fijo, modales, animaciones), rutas provisionales `/catalogo` y `/guias`
- Fase 2 (`catalog-detail-cart`): catálogo con filtros, detalle, favoritos, carrito, toasts
- Fase 3 (`checkout-account-admin`): implementada (cuenta demo, checkout/pedidos y admin local; ver la sección anterior)
- Fase 4 (`content-and-polish`): guías, contacto/newsletter, banner de demo, SEO por ruta, accesibilidad, WebP y lazy
- Fase 5 (`qa-deploy-commercial`): Playwright, Lighthouse, deploy de producción, guion comercial

Los enlaces del Header y Footer a secciones futuras (Catálogo, Guías, Nosotros, Contacto, Entrar, Registro) son placeholders que no navegan.

## Deploy en Vercel

El proyecto se despliega desde la raíz de `bonsai-demo/` (Root Directory = `bonsai-demo` si el repo incluye carpetas superiores).

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- `vercel.json` incluye el rewrite SPA `/(.*) → /index.html` y cabeceras de caché: `/assets/(.*)` inmutable un año e `/index.html` sin caché inmutable.

Con Vercel CLI autenticado (el deploy se hará al cerrar la Fase 5):

```bash
npx vercel link
npx vercel          # preview
npx vercel --prod   # producción
```

Sin sesión o token de Vercel el deploy queda pendiente (ver reporte `docs/bootstrap-report.md`).
