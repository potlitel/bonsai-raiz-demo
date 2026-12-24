# Proposal

## Why

El demo completo necesita garantías de calidad antes de mostrarse a clientes y una URL de producción estable que sirva para venderlo. Esta fase (Fase 5 del plan) incorpora pruebas end-to-end con Playwright, revisión responsive y de rendimiento, despliegue de producción en Vercel con verificaciones de rewrite/caché, documentación final con credenciales demo y un guion de recorrido comercial. Sin esta fase, el riesgo de regresiones en el flujo de compra y de sorpresas en el hosting queda abierto.

## What Changes

- Incorporar Playwright como dependencia de desarrollo y una suite E2E que cubra: carga de Home con tema y datos, filtro de catálogo con URL compartible, detalle y favorito, agregar al carrito, persistencia del carrito tras recarga, registro/login, checkout con cupón y creación de pedido, historial en cuenta, admin edita producto y se refleja en tienda, guías, 404 y captura de lead de newsletter.
- Ejecutar la suite contra el build de producción servido localmente (`npm run preview`), con proyectos de viewport 360×800, 768×1024 y 1440×900 para verificar ausencia de scroll horizontal y elementos clave visibles.
- Revisar rendimiento y calidad con Lighthouse sobre el preview (metas acordadas: Performance ≥ 80 mobile, Accessibility ≥ 90, Best Practices ≥ 90, SEO ≥ 90) y corregir hallazgos críticos sin alterar la fidelidad visual.
- Publicar en Vercel: proyecto con Root Directory `bonsai-demo/`, preview deployments por rama/PR y deploy de producción desde `main`; verificar con `curl` que rutas profundas devuelven `index.html` 200, assets hasheados con caché inmutable, `index.html` sin caché inmutable y archivos del tema con content-type correcto.
- Completar `README.md` (requisitos, comandos, credenciales demo, estructura, alcance, limitaciones, deploy y reset) y crear `docs/guion-demo.md` con el recorrido de venta paso a paso (home → catálogo → detalle → carrito → login/registro → checkout → pedido → admin → export/import) y aclaraciones de demo local.
- **Fuera de alcance**: tests unitarios exhaustivos, CI/CD avanzado con múltiples entornos, backend real, pagos reales, analítica y monitoreo productivo.

## Capabilities

### New Capabilities

- `e2e-quality`: suite Playwright reproducible del flujo crítico, persistencia, admin y responsive en tres viewports, con umbrales mínimos de Lighthouse.
- `production-release`: despliegue de producción en Vercel verificado (rewrites, caché, assets), documentación final y guion comercial de demostración.

### Modified Capabilities

- `static-spa-hosting`: se verifica en producción real el rewrite SPA, los headers de caché y la disponibilidad de assets del tema.
- `local-data-store`, `catalog-browsing`, `product-detail`, `shopping-cart`, `demo-auth`, `checkout-orders`, `local-admin`, `care-guides`: quedan cubiertos por pruebas E2E automatizadas.

## Impact

- `playwright.config.ts`, `tests/e2e/*.spec.ts`, scripts `test:e2e` y `test:e2e:ui` en `package.json`; `@playwright/test` como devDependency (no runtime).
- `docs/guion-demo.md`, `docs/qa-report.md` (resultados Lighthouse, matriz responsive y evidencia de deploy), `README.md` final.
- Proyecto Vercel en producción y previews; sin cambios de esquema IndexedDB ni nuevas dependencias de runtime.
- Posibles ajustes mínimos de CSS/performance derivados de Lighthouse, siempre aditivos y sin rediseñar el template.
