# Reporte de apply — `bootstrap-bonsai-demo` (Fase 0)

Fecha: 2026-12-24

## Resultado

Fase 0 implementada y verificada localmente en `bonsai-demo/`. El único bloqueo es el **deploy en Vercel** (tareas 6.4 y 6.5), porque no hay Vercel CLI instalado ni sesión/token de Vercel disponible en el entorno.

## Evidencia de verificación local

- `npm run typecheck` → código 0.
- `npm run build` → código 0; genera `dist/index.html`, `dist/assets/index-*.js`, `dist/assets/index-*.css`, `dist/images/bonsai/*.jpg` y `dist/theme/*`.
- `npm run preview -- --port 4173 --strictPort` → sirve la SPA con fallback a `index.html`.
- Navegador (Firefox DevTools) contra `http://localhost:4173/`:
  - `document.title` = "Bonsái & Raíz — Bonsáis"; `lang="es"`; `h1` único.
  - Header (`main-header fixed-header`), Footer (`footer`) y 6 tarjetas `.homeya-box` renderizadas con datos del seed.
  - Precios formateados en USD (`320,00 US$`, `185,00 US$`, etc.); un precio editado a `19999` centavos se mostró como `199,99 US$`.
  - Las 6 imágenes `/images/bonsai/*.jpg` cargan (`naturalWidth = 1200`, `200 OK`) con `alt` igual al nombre del producto.
  - Tema aplicado: hojas `/theme/fonts/fonts.css`, `font-icons.css`, `css/bootstrap.min.css`, `swiper-bundle.min.css`, `animate.css`, `styles.css`; `font-family` del body `"DM Sans", sans-serif`, iconos `icomoon`. Sin requests 404 ni scripts jQuery/Bootstrap/WOW/plugin en Network; consola vacía.
  - IndexedDB `bonsai-store` versión 1 con los 11 stores: `articles`, `cartItems`, `categories`, `coupons`, `favorites`, `leads`, `meta`, `orders`, `products`, `reviews`, `users`.
  - Seed inicial: `products = 6`, `categories = 5`, `meta.seedVersion = "2026-12-24.1"`, `meta.settings.name = "Bonsái & Raíz"`. Recargar no duplica.
  - Re-sincronización: al forzar `seedVersion` viejo, recargar restaura los registros del seed y conserva un producto de usuario con otro `id` (7 productos).
  - Editar `meta.settings.name` y recargar actualiza `document.title`, Header y Footer.
  - Ruta directa `/ruta-que-no-existe`: 200 con HTML de la SPA, 404 estilizada con enlace a `/`.
  - IndexedDB no disponible (override de `window.indexedDB` a `undefined` antes de cargar): aparece el aviso en español "No se pudo abrir el almacenamiento local" con botón "Reintentar", sin tarjetas ni errores de consola.
  - Responsive en 360×800, 768×1024 y 1440×900: sin scroll horizontal (`scrollWidth === innerWidth`), 6 tarjetas, imágenes cargadas.
- `openspec validate bootstrap-bonsai-demo` → válido.

## Imágenes del seed

Los intentos de generación con IA fallaron con `Invalid credential`. Como respaldo se generaron 6 ilustraciones de bonsái con Python/Pillow (1200×800, JPEG, ~45–59 KB) en `public/images/bonsai/` con los nombres que referencia el seed. Son reemplazables por las imágenes definitivas manteniendo los mismos paths (previsto en `design.md`, D6); en Fase 1 se puede reintentar la generación con IA para la Home completa.

## Bloqueo de deploy (tareas 6.4 y 6.5)

No hay `vercel` CLI ni credenciales en el entorno (`command -v vercel` vacío). `vercel.json` queda listo en la raíz de `bonsai-demo/` con:

- `framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`.
- Rewrite `/(.*)` → `/index.html`.
- `Cache-Control: public, max-age=31536000, immutable` para `/assets/(.*)` y `public, max-age=0, must-revalidate` para `/index.html`.

Comandos para completar el deploy cuando haya sesión:

```bash
cd bonsai-demo
npx vercel link     # Root Directory = raíz de bonsai-demo/ (o bonsai-demo si el repo es la carpeta padre)
npx vercel          # preview
npx vercel --prod   # producción
```

Verificación pendiente sobre la URL de preview: `GET /ruta-que-no-existe` → 200 HTML; `/theme/css/styles.css` → 200 `text/css`; `/assets/<hash>` → 200 con caché inmutable; `/index.html` sin caché inmutable.
