# Design

## Context

- Base: fases 0–4 aplicadas (demo completo funcional con tema espejo, IndexedDB, checkout, admin, guías, SEO/a11y y assets optimizados).
- Entorno observado: Node 24, npm 11, sin Vercel CLI instalado ni sesión verificada al inicio. Puede ejecutarse `npx vercel` con token/cuenta cuando estén disponibles.
- Este cambio implementa la **Fase 5** del plan (`e2e-quality`, `production-release`).

## Goals / Non-Goals

**Goals**
- Suite Playwright E2E reproducible del flujo crítico, persistencia, admin y responsive.
- Umbrales Lighthouse verificados y documentados.
- Deploy de producción en Vercel verificado (rewrite SPA, caché, assets) y documentación comercial final.

**Non-Goals**
- Cobertura unitaria exhaustiva, CI/CD multi-entorno, monitoreo, backend real y pagos reales.

## Decisions

### D1. Playwright (`e2e-quality`)

- `@playwright/test` como `devDependency` (no runtime). `playwright.config.ts`:
  - `testDir: './tests/e2e'`, `fullyParallel: false` (evita choques de estado), `workers: 1` por defecto.
  - `webServer`: `npm run preview -- --port 4173 --strictPort` con `url: 'http://localhost:4173'`, `reuseExistingServer: !process.env.CI`; `use.baseURL` igual. El build se ejecuta antes (`npm run build` en el script `test:e2e` o `globalSetup` que corre `npm run build`).
  - Proyectos/viewports: `mobile-360` (360×800), `tablet-768` (768×1024), `desktop-1440` (1440×900). Los tests de flujo crítico corren en desktop; los de responsive corren en los tres.
  - `reporter: [['list'], ['html', { open: 'never' }]]`; salida HTML en `playwright-report/` ignorada por git.
- Cada test parte de un contexto nuevo (IndexedDB vacío) y usa selectores por rol/label/texto; se permiten atributos `data-testid` solo cuando no haya selector estable, sin efectos visuales.
- Archivos de test:
  - `home.spec.ts`: Home carga tema (CSS computado de `.tf-btn`/`.homeya-box`), secciones esperadas, 6+ cards del seed, sin 404 de `/theme/*` ni `/images/bonsai/*`, sin scripts jQuery/Bootstrap/WOW en Network.
  - `catalog.spec.ts`: filtro por categoría y precio actualiza URL; abrir URL filtrada restaura controles y resultados; orden por precio; estado vacío y limpiar filtros; detalle desde card; slug inexistente.
  - `cart-favorites.spec.ts`: favorito persiste recarga y contador; agregar al carrito desde detalle; recarga conserva carrito y badge; límite de stock; eliminar ítem; carrito vacío.
  - `auth-checkout.spec.ts`: registro nuevo, logout, login; protección `/cuenta` con `next`; fusión de carrito invitado; checkout con cupón `BONSAI10`; pedido `BNS-0001` en confirmación y `/cuenta`; stock descontado verificable en catálogo/admin; pedido de otro usuario no visible.
  - `admin.spec.ts`: login admin; crear/editar producto reflejado en catálogo; eliminar producto; cambiar estado de pedido a `enviado` reflejado en cliente; cancelar repone stock; reset de seed conserva usuarios/pedidos; export descarga JSON e import válido restaura datos; import inválido muestra error.
  - `content.spec.ts`: guías listado/detalle/slug inexistente; newsletter guarda lead (mensaje de éxito y deduplicación); contacto; banner demo descartable; 404 estilizada.
  - `responsive.spec.ts`: en 360/768/1440 sin scroll horizontal en `/`, `/catalogo`, `/producto/<slug>`, `/carrito`, `/guias`; menú móvil visible en 360 y ausente en 1440.
- Scripts npm: `test:e2e`: `npm run build && playwright test`; `test:e2e:ui`: `playwright test --ui`. `npx playwright install chromium` documentado en README (no se Asume instalado; verificar en apply).

### D2. Lighthouse y revisión manual

- Ejecutar Lighthouse (móvil, `npx lighthouse <url> --only-categories=performance,accessibility,best-practices,seo --form-factor=mobile --output=json`) contra el preview local (`npm run preview`) y contra producción tras el deploy; guardar resumen (puntuaciones, LCP/CLS/TBT) en `docs/qa-report.md`.
- Umbrales: Performance ≥ 80, Accessibility ≥ 90, Best Practices ≥ 90, SEO ≥ 90. Si un umbral no se alcanza, se corrige lo razonable sin rediseñar el template (p. ej. preload de fuentes no aplica porque son remotas; lazy de imágenes, tamaños, contraste, labels) y se documenta cualquier excepción con justificación.
- Matriz manual de fidelidad en `docs/qa-report.md`: filas Home/Catálogo/Detalle/Carrito/Guías × 360/768/1440 con estado y observación comparando contra `../realestate/realestate` (referencia de solo lectura); capturas opcionales en `docs/capturas/` si aportan.

### D3. Vercel (`production-release`)

- `vercel.json` ya existe desde Fase 0 (framework `vite`, `buildCommand: npm run build`, `outputDirectory: dist`, rewrite `/(.*)`→`/index.html`, headers para `/assets/(.*)` inmutable e `/index.html` `max-age=0, must-revalidate`). En este cambio se verifica y ajusta si Vercel reporta advertencias.
- Proyecto Vercel: Root Directory = raíz de `bonsai-demo/`; preview deployments habilitados para ramas/PR; producción desde `main`. Sin variables de entorno obligatorias.
- Flujo CLI (cuando haya credenciales):
  1. `npx vercel link` (crear/vincular proyecto, Root Directory `./`).
  2. `npx vercel` para preview y `npx vercel --prod` para producción.
  3. Verificación con `curl -sI`/`curl -s` sobre la URL devuelta (guardar evidencia en `docs/qa-report.md`):
     - `GET /producto/ficus-retusa` → `200`, `content-type: text/html`, cuerpo con `id="root"`/`<div id="root">`.
     - `GET /theme/css/styles.css` → `200`, `content-type: text/css`.
     - `GET /assets/<bundle>.js` → `200`, `cache-control` con `max-age=31536000` e `immutable`.
     - `GET /index.html` → `200`, sin `immutable`.
     - `GET /images/bonsai/<archivo>.webp` → `200`, `content-type: image/webp`.
  4. Navegación en Firefox sobre la URL de producción: Home con tema y datos, ruta profunda y 404, flujo de compra.
- Si no hay credenciales de Vercel durante el apply: completar todo lo local, registrar el bloqueo en `docs/qa-report.md` y en la tarea 6.1/6.2 como pendiente explícita con los comandos exactos; no simular el deploy.

### D4. Documentación final

- `README.md`: descripción del demo y stack; requisitos (Node 20+); instalación/desarrollo/build/preview/typecheck/E2E; estructura; alcance por fases con nombres de cambios OpenSpec; credenciales demo (`admin@bonsai.local` / `Admin1234!`, `cliente@bonsai.local` / `Cliente1234!`) y cupón `BONSAI10`; limitaciones (datos por navegador, pagos simulados, login local no seguro, metadatos SEO en cliente); cómo resetear IndexedDB (DevTools → Application → IndexedDB → eliminar `bonsai-store` o desde `/admin`); deploy en Vercel y verificación; URL de producción si existe.
- `docs/guion-demo.md`: guion paso a paso para presentar el demo (Home y fidelidad visual, catálogo/filtros, detalle/favorito, carrito, registro/login, checkout con cupón, confirmación/WhatsApp, cuenta, admin productos/pedidos/reset/export-import, guías, responsive y cierre comercial con aclaración de demo local). Incluye tiempos sugeridos y qué destacar en cada paso.
- `docs/qa-report.md`: resultados Playwright (resumen), Lighthouse, matriz responsive/fidelidad, evidencia de verificación de producción con fecha/URL y bloqueos.

### D5. Verificación

- `npm run typecheck`, `npm run build`, `npm run test:e2e` (verde), Lighthouse sobre preview y producción (umbrales), `curl` de verificación de producción, recorrido del guion en navegador limpio, `openspec validate qa-deploy-commercial`.

## Risks / Trade-offs

- **Sin credenciales de Vercel:** el deploy queda bloqueado; se mitiga dejando build/preview/pruebas locales completas y documentación lista, con bloqueo explícito.
- **Playwright en entorno sin navegadores:** requiere `npx playwright install chromium`; se documenta y se ejecuta en el apply si la red lo permite.
- **Lighthouse y fuentes remotas:** Google Fonts puede penalizar LCP/rendimiento; si el umbral no se alcanza se evalúa self-hosting de fuentes como tarea correctiva documentada (sin cambiar tipografías).
- **UI con datos persistentes:** los tests E2E usan contextos limpios; no dependen de datos residuales de ejecuciones previas.
- **Vercel rewrite first:** Vercel aplica rewrites después de comprobar archivos estáticos; se verifica explícitamente que `/theme/*`, `/images/*` y `/assets/*` no se reescriban a `index.html`.
