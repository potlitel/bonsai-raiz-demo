# Plan — Demo vertical: E-commerce de bonsáis

> **Estado:** aprobado (defaults confirmados; SDD con OpenSpec)
> **Fecha:** 2026-12-24
> **Carpeta del proyecto:** `bonsai-demo/` (nueva, independiente del repo del template)
> **Referencia:** template Homzen en `../realestate/realestate/` (solo lectura)
> **Gestión:** OpenSpec (`openspec/`) — cada fase se propone e implementa como un cambio SDD

## 1. Objetivo y alcance

Construir una **pieza demostrativa** para comercializar bonsáis: un e-commerce con el mismo estilo visual del template Homzen, **sin backend**, con todos los datos viviendo en **IndexedDB** del navegador y desplegado como sitio estático en **Vercel**.

Incluye:

- Home basada en las secciones del template adaptadas a una tienda de bonsáis.
- Catálogo con filtros, búsqueda y orden.
- Detalle de producto con galería, cuidados y productos relacionados.
- Carrito persistente, favoritos y cupón demo.
- Checkout simulado (sin pago real) con creación de pedido.
- Cuenta demo local (login/registro, historial de pedidos).
- Panel `/admin` local demo: CRUD de productos, gestión de pedidos, reset de seed y export/import JSON.
- Guías de cuidado (blog) como contenido de ejemplo.

Queda **fuera** de este plan (fases futuras):

- Backend Strapi, autenticación real y pagos reales (Stripe/MercadoPago).
- Sincronización entre dispositivos/usuarios.
- Multi-tenant, multi-idioma y sitio genérico white-label.

---

## 2. Decisiones base

### Stack

- **React 19 + Vite + TypeScript + React Router** → SPA.
- Razón: el demo es una aplicación rica en estado del lado del cliente (catálogo, carrito, cuenta, admin sobre IndexedDB); el deploy estático en Vercel es trivial y el sitio genérico futuro con Strapi puede ir en Astro reutilizando los mismos componentes de tema.
- Dependencias de runtime: solo `react`, `react-dom`, `react-router` (si se exige estricta ausencia de terceros, el router se reemplaza por un micro-router propio con History API).
- **Cero librerías** de UI, CSS, estado, carrito, animaciones o wrappers de IndexedDB.

### Regla de estilo

- **Regla de oro — copia fiel tipo espejo:** mismo CSS, mismo markup y clases, mismos assets decorativos, mismas proporciones y recortes de imagen, mismas animaciones y los mismos breakpoints responsive del template. Solo se sustituyen textos y fotos por contenido de bonsáis conservando medidas; cualquier CSS adicional es mínimo, aditivo y no altera la apariencia de clases existentes. Prohibido rediseñar o "modernizar".
- Se importan tal cual: `css/styles.css`, `css/bootstrap.min.css`, `css/animate.css`, `css/swiper-bundle.min.css`, fuentes e `icomoon`.
- Se conserva el **markup y las clases originales** de cada sección; se respeta el diseño desktop y responsive.
- Se conserva la copia vendor del template de **Swiper** para los carruseles.
- Se **reemplaza** la capa jQuery/Bootstrap JS por React/TS nativo:
  - tabs, modales, menú móvil, buscador desplegable, preloader;
  - header fijo, botón de volver arriba, contadores;
  - animaciones al scroll con `IntersectionObserver` (sin WOW.js);
  - botones de cantidad, mostrar/ocultar contraseña;
  - slider de precio con `<input type="range">` nativo estilizado (sin noUiSlider);
  - selects estilizados sin nice-select.

### Repositorio y SDD

- **Carpeta nueva del proyecto:** `bonsai-demo/`, hermana del repo del template (`realestate/realestate/`), con su propio repositorio git y su `openspec/`.
- El template original queda **intacto como referencia de solo lectura**; los assets de tema (CSS, fuentes, iconos, imágenes) se copian al proyecto.
- **Spec-Driven Development con OpenSpec:** cada fase del plan se propone como un cambio (`openspec/changes/<nombre>/`) con `proposal.md`, `specs/`, `design.md` y `tasks.md`; la implementación (apply) empieza solo cuando el cambio está aprobado. Los cambios se archivan al completarse.
- Estructura prevista:

```
realstate/
├── realestate/                 # repo del template Homzen (referencia, no se toca)
└── bonsai-demo/                # proyecto nuevo (repo git propio)
    ├── docs/plan-bonsai-demo.md
    ├── openspec/
    │   ├── config.yaml
    │   ├── changes/            # cambios SDD (p. ej. bootstrap-bonsai-demo)
    │   └── specs/              # specs consolidadas por capability
    ├── public/
    │   ├── theme/              # css/, fonts/, images/ originales del template
    │   └── images/bonsai/      # imágenes propias del demo
    ├── src/
    │   ├── components/         # UI con markup/clases del template
    │   ├── pages/
    │   ├── db/                 # schema, helpers IndexedDB, repositorios
    │   ├── seed/               # JSON de seed versionado
    │   ├── state/              # contexts (carrito, auth, favoritos)
    │   └── styles/             # imports/overrides mínimos
    ├── vercel.json
    └── package.json
```

---

## 3. Mapa: template original → tienda de bonsáis

| Sección original | En el demo | Nota |
|---|---|---|
| Header / nav | Inicio, Catálogo, Guías, Nosotros, Contacto + buscador, carrito con contador, favoritos, cuenta | Mantener estilos; menú móvil actual |
| Hero slider + form de búsqueda | "Encuentra tu bonsái": slides + filtros (categoría, precio, dificultad, tipo) que llevan a `/catalogo?...` | Sliders de precio → inputs range nativos |
| Recommended Properties + tabs | Bonsáis destacados, tabs por categoría: Todos, Interior, Exterior, Shohin, Bosque… | Reutilizar `homeya-box` |
| Locations | Categorías / colecciones con imagen | Indoor, Outdoor, Shohin, Cascada, Bosque |
| Services | "Cómo funciona / Servicios": elige, envío protegido, asesoría | |
| Benefits | "Por qué elegirnos": cultivo, garantía viva, envío, acompañamiento | |
| Top Properties | Bonsáis de colección / ofertas | |
| Testimonials | Reseñas de clientes | |
| Agents | Maestros cultivadores / equipo | |
| Latest news | Guías de cuidado (artículos) | `/guias` y `/guias/:slug` |
| Partners | Sellos de confianza / envío / alianzas | |
| Footer + newsletter | Contacto + suscripción demo (se guarda en IndexedDB) | |
| Modales Login / Register | Login/registro demo local | Después, el mismo markup para Strapi |

### Campos de la card (`homeya-box`)

| Original | Bonsái |
|---|---|
| Imagen | Foto del bonsái |
| `Featured` / `For Sale` | `Destacado`, `Última unidad`, `Nuevo` |
| Tag de tipo | Categoría (Interior, Exterior…) |
| Título | Nombre del bonsái |
| Dirección | `Especie · Edad` (ej. `Ficus retusa · 12 años`) |
| Camas / baños / pies² | Altura (cm), edad (años), dificultad |
| Avatar + nombre | Cultivador / artesano |
| Precio / SqFT | Precio (guardado en centavos) |

---

## 4. Rutas de la SPA

```
/                    Home
/catalogo            Catálogo con filtros/orden (estado en query params)
/producto/:slug      Detalle: galería, precio, stock, cuidados, relacionados
/carrito             Carrito
/checkout            Checkout demo (pago simulado, sin datos reales de tarjeta)
/pedido/:id          Confirmación de pedido
/cuenta              Cuenta demo: perfil, favoritos, pedidos (protegida)
/entrar              Login / Registro demo
/guias               Listado de guías
/guias/:slug         Detalle de guía
/admin               Panel local demo (rol admin): CRUD productos, pedidos, reset seed, export/import JSON
/*                   404 con el estilo del template
```

---

## 5. Modelo de datos en IndexedDB

Base: `bonsai-store` (schema versionado con `onupgradeneeded`).

| Store | Key / índices | Contenido |
|---|---|---|
| `products` | key `id`; idx `slug` único, `categoryId`, `priceCents`, `difficulty`, `featured` | nombre, especie, categoría, precio en centavos, `compareAtCents`, stock, badges, edad, altura, maceta, cuidados, descripción, imágenes, rating |
| `categories` | key `id`; idx `slug` | nombre, descripción, imagen, orden |
| `users` | key `id`; idx `email` único | nombre, email, `passHash` + `salt` (Web Crypto SubtleCrypto), rol `customer`/`admin` |
| `cartItems` | key `id` = `${ownerId}:${productId}`; idx `ownerId` | `productId`, `qty`, `addedAt` (owner = `guest` o `userId`) |
| `favorites` | key `id` = `${ownerId}:${productId}`; idx `ownerId` | |
| `orders` | key `id` (`BNS-0001`); idx `ownerId`, `createdAt` | snapshot de ítems (nombre/precio/imagen), totales, envío, método de pago demo, estado |
| `reviews` | key `id`; idx `productId` | autor, rating, texto, fecha |
| `articles` | key `id`; idx `slug` único, `publishedAt` | guías de cuidado |
| `coupons` | key `code` | ej. `BONSAI10` (opcional) |
| `leads` | key `id` | contacto / newsletter demo |
| `meta` | key/value | `schemaVersion`, `seedVersion`, `orderCounter`, settings |

### Reglas de implementación

- **Seed idempotente**: `src/seed/*.json` (12–16 productos, 5–6 categorías, 3 guías, testimonios, equipo, partners, settings). Al abrir la app, si el store está vacío o cambió `seedVersion`, se puebla en una transacción.
- **Capa de datos**: helpers propios para promisificar IndexedDB (`requestToPromise`, `txDone`) y repositorios por entidad. La UI nunca toca IndexedDB directamente.
- **Pedido atómico**: en una sola transacción `readwrite` sobre `products`, `orders`, `cartItems` y `meta` (cubre varios stores): valida stock, crea el pedido, descuenta stock, limpia el carrito y avanza el contador de pedidos.
- **Persistencia total**: carrito, favoritos, sesión, pedidos y cambios de admin sobreviven recargas. El carrito de invitado se fusiona al iniciar sesión.
- **Limitaciones a comunicar**: cada navegador tiene su propia base; los pedidos de un visitante no llegan al admin. Se mostrará un banner de "Demo local" y se ofrecerá export/import JSON; opcionalmente el checkout puede armar un resumen para WhatsApp/mailto. El hash de contraseña con Web Crypto es buena práctica, pero el login es local y no constituye seguridad real.

---

## 6. Fases y entregables

Cada fase se gestiona como un **cambio OpenSpec independiente** (propuesta → specs → diseño → tareas → apply → archivo). Todos los cambios de planificación están creados y validados en `openspec/changes/`:

| Fase | Cambio OpenSpec | Capacidades nuevas |
|---|---|---|
| 0 | `bootstrap-bonsai-demo` | `local-data-store`, `storefront-shell`, `static-spa-hosting` |
| 1 | `port-home-theme` | `home-mirror`, `native-theme-behaviors`, `home-responsive-fidelity` |
| 2 | `catalog-detail-cart` | `catalog-browsing`, `product-detail`, `favorites`, `shopping-cart`, `commerce-toasts` |
| 3 | `checkout-account-admin` | `demo-auth`, `checkout-orders`, `local-admin` |
| 4 | `content-and-polish` | `care-guides`, `contact-newsletter`, `demo-disclosure`, `route-metadata-accessibility`, `asset-performance-states` |
| 5 | `qa-deploy-commercial` | `e2e-quality`, `production-release` |

### Fase 0 — Fundaciones

- Cambio OpenSpec `bootstrap-bonsai-demo`: app Vite + React + TS + Router en `bonsai-demo/`; `vercel.json` con rewrite SPA.
- Tema original copiado a `public/theme/` (CSS, fuentes, iconos e imágenes con sus rutas relativas intactas).
- Tipos de dominio, esquema IndexedDB (`bonsai-store`), seed mínimo (4–6 productos y categorías) y primeras imágenes de bonsáis en `public/images/bonsai/`.
- Shell inicial con Header/Footer del template y primeras cards leyendo el seed desde IndexedDB; preview en Vercel.
- **Entregable:** app esqueleto con estilos originales cargando y seed persistido en IndexedDB, desplegable en Vercel.

### Fase 1 — Port del tema + Home

- Header, Footer, Hero/Slider y secciones de la tabla anterior como componentes.
- Reescritura de comportamientos en React/TS nativo; Swiper conservado.
- Datos reales desde IndexedDB; responsive fiel en 360 / 768 / 1440.
- **Entregable:** Home completa, visualmente fiel al template, con datos de bonsáis.

### Fase 2 — Catálogo, detalle y carrito

- Catálogo con filtros/orden sincronizados con la URL.
- Detalle de producto con galería, especificaciones y cuidados; relacionados.
- Favoritos, carrito persistente con validación de stock y feedback (toasts con estilos del template).
- **Entregable:** flujo navegar → filtrar → agregar al carrito funcionando y persistido tras recargar.

### Fase 3 — Checkout, cuenta demo y admin local

- Login/registro demo con Web Crypto; rutas protegidas.
- Checkout simulado: dirección, envío, cupón, resumen y creación atómica del pedido.
- Confirmación con número de pedido e historial en `/cuenta`.
- `/admin`: CRUD de productos, cambio de estado de pedidos, reset de seed, export/import JSON.
- **Entregable:** compra end-to-end simulada + administración local. **MVP demostrable.**

### Fase 4 — Contenido y pulido

- Guías de cuidado (listado y detalle); contacto/newsletter demo.
- Meta/OG por ruta, accesibilidad (focus, labels, modales), imágenes optimizadas (WebP, lazy), estados de carga/vacío/error, banner de demo y textos legales.
- **Entregable:** demo "completo" listo para presentar.

### Fase 5 — QA, deploy en Vercel y empaquetado comercial

- Pruebas E2E con Playwright: home, filtro, agregar al carrito, checkout, persistencia tras recarga, admin.
- Revisión responsive y Lighthouse; deploy en Vercel (Root Directory: raíz de `bonsai-demo/`, previews por rama).
- README con credenciales demo y limitaciones; guion de recorrido para vender.
- **Entregable:** URL pública + material de demostración.

**MVP comercializable:** Fases 0–3 + deploy mínimo de Fase 5. **Demo completo:** hasta Fase 5.

---

## 7. Despliegue en Vercel

- Build estático (`dist/`), sin funciones serverless.
- `vercel.json`: rewrite de `/(.*)` → `/index.html` para el routeo SPA; headers de caché larga para `/assets/*`; imágenes locales servidas por el CDN de Vercel.
- Root Directory: raíz de la carpeta `bonsai-demo/`; preview deployments por rama/PR.
- Variables de entorno solo si se agregan flags de demo.

---

## 8. Criterios de aceptación (QA)

- **Visual:** la Home y las páginas replican la estética y el responsive del template; sin errores de consola; sin Bootstrap JS ni jQuery.
- **Funcional:** el seed se ejecuta una sola vez; carrito, favoritos, sesión y pedidos persisten tras recargar; el stock se descuenta atómicamente; hay estados vacíos y de error.
- **Admin:** los cambios de productos se reflejan en la tienda; reset de seed y export/import funcionan.
- **Calidad:** Lighthouse ≥ 90 en performance/best practices/accessibility (SEO sujeto a ser SPA); imágenes optimizadas; navegación por teclado y modales accesibles.
- **E2E:** suite Playwright verde en los flujos críticos.
- **Deploy:** URL de Vercel operativa con rutas profundas recargables (rewrite OK).

---

## 9. Riesgos y puntos de atención

- **SEO limitado por ser SPA:** aceptable para el demo; el sitio genérico público conviene hacerlo con Astro/SSR o prerender.
- **IndexedDB por dispositivo:** no hay datos compartidos entre visitantes; comunicarlo como parte de la naturaleza demo.
- **Modo incógnito / almacenamiento bloqueado:** detectar disponibilidad de IndexedDB y mostrar aviso.
- **Fidelidad del script original:** la capa jQuery es extensa; priorizar los comportamientos visibles en el demo y documentar lo omitido.
- **Licencia del template:** confirmar que la licencia del template gratuito permita uso comercial derivado antes de venderlo.
- **Assets:** las fotos actuales son de inmuebles; hay que producir un set coherente de imágenes de bonsáis.

---

## 10. Decisiones confirmadas

1. **Stack:** React 19 + Vite + TypeScript + React Router (SPA), sin librerías de UI/CSS/estado/wrappers de IndexedDB.
2. **Marca e idioma:** nombre tentativo "Bonsái & Raíz", español, moneda USD (configurable en `meta.settings`).
3. **Imágenes:** generadas con IA en la Fase 0 (`public/images/bonsai/`).
4. **Alcance:** MVP hasta Fase 3; preview en Vercel desde Fase 1; demo completo al cerrar Fase 5.
5. **Checkout demo:** pago simulado + envío opcional del resumen del pedido por WhatsApp/mailto.
6. **Gestión y ubicación:** SDD con OpenSpec en carpeta nueva `bonsai-demo/`; template original solo como referencia.

---

## 11. Próximo paso inmediato

Aplicar el cambio OpenSpec `bootstrap-bonsai-demo` (Fase 0): scaffold Vite + React + TS + Router, tema original en `public/theme/`, capa IndexedDB con seed mínimo, shell inicial y configuración de Vercel. Las fases siguientes se proponen como cambios OpenSpec separados.
