# Design

## Context

El home actual (`src/pages/HomePage.tsx`) usa `useReveal` para replicar WOW.js con `IntersectionObserver` y `useSwiper` para inicializar los carruseles con el Swiper vendor del template. La comparación con la referencia `../realestate` (index.html, `js/carousel.js`, `js/animation_heading.js` y CSS del template) mostró:

- `HeroSlider` renderiza un único `.item-text` visible y un carrusel extra `.tf-sw-hero`; la referencia home-1 no tiene swiper de hero y su título rota 3 `.item-text` cada 2500 ms con el ancho del wrapper fijado al texto más largo.
- `useSwiper` inicializa partner con `loop: slidesCount > previewLg`; con 5 partners y `previewLg = 5` el loop queda desactivado, mientras `carousel.js` usa `loop: true` fijo.
- `useReveal` observa cada `.wow` contra el viewport; las slides recortadas horizontalmente dentro de `.swiper` no intersectan y quedan con `.bonsai-reveal-init` (`opacity: 0`).
- `TestimonialsSlider` aplica el mismo retardo `.2s` a todas las tarjetas; la referencia escalona la entrada.
- `FeaturedTabs` alterna `.active` y `.show` en el mismo render; la referencia (Bootstrap Tabs) deja el panel entrante sin `.show` en opacidad 0 y lo aplica en un frame posterior para transicionar a opacidad 1 en `0.15s linear`.
- `CategoriesSlider` reutiliza las imágenes de categoría `1200×800`: a 1440 px la tarjeta queda horizontal (~466,67×311,11), mientras la referencia usa imágenes verticales `440×587` que rinden ~466,67×622,58 a 1440 px (3 vistas).
- `useSwiper` mapea `nextEl` a `.nav-next-location`/`.nav-next-testimonial` y `prevEl` a `.nav-prev-*`; `js/carousel.js` hace lo inverso (`.nav-prev-*` es `nextEl` y `.nav-next-*` es `prevEl`) en Location y testimonios.
- En Top Properties, la variante `list` de `BonsaiCard` muestra las imágenes horizontales de catálogo en una columna ancha (~498×332 a 1440 px); la referencia usa miniaturas cuadradas `220×220` en una columna de ~220 px y tarjetas de ~223 px de alto.

El CSS del template (`public/theme/css/styles.css`, `animate.css`, `bootstrap.min.css`) ya contiene `.animationtext.slide`, `.cd-words-wrapper`, `.item-text.is-visible/.is-hidden`, `.flat-slider.home-1`, `.overlay`, `.fade`/`.tab-pane`, las reglas hover de las secciones y las animaciones usadas. Los reveals `.wow` y los efectos hover de Recommended, Location, Services, Benefit y Top Properties ya funcionan en la working tree gracias al CSS del template y al ajuste de `useReveal` de la tarea 3.1; no hace falta CSS nuevo de animación para esas secciones.

## Goals / Non-Goals

**Goals:**

- Reproducir con React/TS nativo la rotación del título, el fondo estático home-1, el marquee de partners, el revelado vertical de tarjetas en carruseles y el fade de categorías de Recommended.
- Alinear con el template la proporción de imágenes de Location, el tamaño de la miniatura de lista de Top Properties y la dirección de navegación de Location y testimonios.
- Mantener intacto el markup/clases del template y el CSS vendor; retirar solo CSS aditivo propio que queda sin uso y añadir únicamente clases locales acotadas para proporciones de imágenes.
- Cubrir de forma explícita y verificable los reveals `.wow` con clases auxiliares y los efectos hover de Recommended, Location, Services, Benefit y Top Properties.
- Respetar `prefers-reduced-motion` y evitar contenido oculto o re-animaciones al actualizar el store.

**Non-Goals:**

- No portar las variantes `.animationtext` (`letters`, `clip`, `type`, `loading-bar`), no usadas en el home.
- No cambiar el timing del preloader ni los valores/timing de los contadores (brechas P3), ni el seed, activos de imagen, rutas o almacenamiento.
- No añadir dependencias, no reemplazar Swiper vendor y no modificar archivos de `public/theme/`.
- No rediseñar el contenido ni igualar cantidades de tarjetas/servicios/beneficios del template: el demo conserva los datos del seed.

## Decisions

### D1. Rotación del título con hook nativo `useRotatingWords`

- Nuevo hook en `src/hooks/useRotatingWords.ts` que recibe la lista de palabras y un intervalo (2500 ms por defecto) y devuelve `activeIndex` y `wrapperRef`.
- `HeroSlider` conserva el markup `h1.text-white.animationtext.slide > span.tf-text.s1.cd-words-wrapper > span.item-text` con las palabras derivadas de `content.hero` (`highlight` de cada entrada) y el prefijo del `title` de la primera entrada.
- El hook mide el ancho de cada `.item-text` (refs o `querySelectorAll`) y aplica `width: <max>px` inline al wrapper, replicando `animation_heading.js`; remide cuando `document.fonts?.ready` resuelve y en `resize`.
- El cambio de palabra es por estado React: `is-visible` en la activa e `is-hidden` en las demás; las animaciones `slide-in`/`slide-out` ya existen en `animate.css`. Con una sola palabra no se programa temporizador; con `prefers-reduced-motion: reduce` se mantiene la primera visible sin intervalo.
- Alternativa descartada: portar `animation_heading.js` completo con manipulación DOM y jQuery; añade código no usado y sale de la regla nativa.

### D2. Hero estático fiel a home-1

- `HeroSlider` deja de usar `useSwiper` y elimina el bloque `.tf-sw-hero` / `.swiper-pagination-hero`. La `<section className="flat-slider home-1">` recibe solo `style={{ backgroundImage: url(hero[0].image) }}` cuando hay imagen; el resto (`background-size: cover`, `background-position`, `background-attachment: fixed`, `.overlay`) viene de `.flat-slider.home-1` del template.
- `content.hero[0]` sigue aportando imagen, título y subtítulo; las tres entradas siguen aportando las palabras rotativas. El seed no cambia.
- Se elimina el tipo `'hero'` y su rama en `useSwiper.ts`, y se retiran de `src/styles/native.css` los bloques `.bonsai-hero-slider`, `.bonsai-hero-img` y `.swiper-pagination.bonsai-hero-pagination`, ya sin uso.
- Alternativa descartada: conservar el slider de fondo por ser un extra atractivo; rompe la copia fiel del home-1 y fue diagnosticada como divergencia P2.

### D3. Partner en bucle continuo como `carousel.js`

- En `useSwiper.ts`, la rama `partner` pasa a `loop: true` incondicional y se elimina el cálculo `slidesCount > previewLg`; se mantienen `autoplay: { delay: 0, disableOnInteraction: false }`, `speed: 3000`, `spaceBetween` y breakpoints 450/768/992 con `previewSm`/`previewMd`/`previewLg` y `space` de los `data-*`.
- El vendor es el mismo Swiper copiado del template que en la referencia funciona con 5 partners y `previewLg = 5`; no se añaden clones manuales.
- Para replicar el `hover` de `carousel.js`, el hook registra `pointerenter`/`pointerleave` sobre el contenedor partner llamando `swiper.autoplay?.stop()` / `start()`, con limpieza en el `return` del efecto. Se conserva `pauseOnMouseEnter: true` como en la configuración original.
- Alternativa descartada: clonar slides en React para forzar loop; duplicaría nodos y lógica ya resuelta por Swiper.

### D4. Revelado de `.wow` en carruseles por el contenedor

- En `useReveal.ts` se separa la lista de nodos `.wow`: los que no están dentro de `.swiper` mantienen el `IntersectionObserver` individual actual; los que están dentro se agrupan por su `.swiper` más cercano.
- Por cada `.swiper` con nodos pendientes se observa el contenedor raíz (vertical) con el mismo umbral y `rootMargin` inferior; al intersectar, se revelan todos sus `.wow` descendientes con una función común `reveal(node)` que retira `.bonsai-reveal-init`, añade `.animated` y la clase de animación (`fadeIn`, `fadeInUpSmall`, etc.), aplica `data-wow-delay`/`data-wow-duration` y añade `.bonsai-revealed`.
- Motivo: el recorte horizontal de `.swiper` impide que `IntersectionObserver` individual marque las slides 3–4; observar la raíz por posición vertical replica el disparo de WOW.js por scroll y mantiene la entrada animada de todas las tarjetas.
- `reveal` ignora nodos que ya tengan `.animated` o `.bonsai-revealed` para que las re-ejecuciones del efecto (dependencias del store) no vuelvan a ocultar tarjetas. En `prefers-reduced-motion` o sin `IntersectionObserver` se revelan todos sin animación, como hoy.
- Alternativa descartada: usar `rootMargin` horizontal gigante; el recorte por ancestros con `overflow: hidden` sigue haciendo intersección nula y no resuelve el caso.

### D5. Retardos escalonados de testimonios

- `TestimonialsSlider` asigna `data-wow-delay` por índice: `0.2s`, `0.4s`, `0.6s`, `0.8s` para las cuatro primeras tarjetas (tope `0.8s` si hubiera más), en lugar de `.2s` fijo.
- Se mantiene `.wow.fadeIn` solo en `.box-tes-item`; no se añade `.wow` al `.swiper-slide` para evitar el doble fade anidado de la referencia.
- No se requiere CSS nuevo: `animate.css` y los estilos del template ya definen `fadeIn` y la duración `2000ms` vía `data-wow-duration`.

### D6. Fade de categorías en Recommended con estado React

- `FeaturedTabs` separa la pestaña activa (`active`) de la marca de visibilidad del panel (por ejemplo `shownId` o `show`). En la carga inicial el panel activo se renderiza con `.tab-pane.fade.active.show` y opacidad 1, sin fade de entrada.
- Un cambio de categoría, disparado por clic o por teclado, actualiza `active` de inmediato y deja el panel entrante como `.tab-pane.fade.active` (sin `.show`, opacidad 0 por `.fade:not(.show)`), ocultando el saliente al perder `.active`. Un efecto con `requestAnimationFrame` aplica `.show` en un frame posterior para que la transición `opacity .15s linear` de `bootstrap.min.css` se ejecute; el frame pendiente se cancela en cleanup y los cambios rápidos convergen al último panel activo con `.show`.
- Con `prefers-reduced-motion: reduce`, el panel activo recibe `.show` de forma inmediata (el CSS de Bootstrap también anula la transición). Se conservan los atributos ARIA, el foco y el manejo de flechas/Home/End.
- Se reutilizan las clases y reglas Bootstrap ya cargadas; no se añade Bootstrap JS ni CSS nuevo de fade.
- Alternativa descartada: añadir una animación CSS propia o copiar la lógica de Bootstrap Tabs; duplica comportamiento ya presente en el CSS del template.

### D7. Proporción vertical de imágenes de Location con clase aditiva

- En `CategoriesSlider.tsx`, el contenedor de imagen de `.box-location` recibe una clase local aditiva `bonsai-location-media` (conservando `.image` y el resto del markup). En `src/styles/native.css` se define `aspect-ratio: 440 / 587; overflow: hidden;` para esa clase y `display: block; width: 100%; height: 100%; object-fit: cover;` para su `img`.
- A 1440 px la tarjeta conserva el ancho que fija Swiper (~466,67 px, 3 por vista) y la altura pasa a ~622,58 px, igual que la referencia `440×587`; en 360/768 escala proporcionalmente sin deformar la imagen. El recorte centrado de `object-fit: cover` es aceptable frente a generar nuevos assets.
- Se mantienen sin cambios el autoplay de 2000 ms, `loop`, `centeredSlides`, breakpoints, el overlay de slides no vecinas y el hover `.box-location:hover` de 0.6 s del template.
- Alternativa descartada: generar recortes verticales y actualizar seed/IndexedDB; suma assets y rompe la restricción de no tocar datos para una corrección de presentación.

### D8. Mapeo de navegación de Location y testimonios como `carousel.js`

- En `useSwiper.ts`, las ramas `location` y `testimonial` pasan a `nextEl: '.nav-prev-location'` / `prevEl: '.nav-next-location'` y `nextEl: '.nav-prev-testimonial'` / `prevEl: '.nav-next-testimonial'`, replicando literalmente `js/carousel.js`. Los nombres `.nav-prev-*`/`.nav-next-*` del template están cruzados respecto a los iconos (`icon-arr-r` está en `.nav-prev-*`), por lo que el mapeo literal es el correcto para que la flecha derecha avance.
- Se conserva `clickable: true`, el autoplay de Location (`delay: 2000`, `disableOnInteraction: false`), `speed: 2000`, `loop`, `centeredSlides` y los breakpoints existentes; Testimonios conserva sus vistas y espacio.
- Se agrega un comentario breve en el hook para evitar que una futura “corrección” vuelva a invertir los selectores.
- Alternativa descartada: renombrar clases del markup; rompería la copia fiel del template y estilos posicionales de las flechas.

### D9. Miniatura cuadrada de lista en Top Properties

- La variante `list` de `BonsaiCard` (usada por `CollectionSection`) recibe una clase local aditiva `bonsai-property-list-card` en su `.homeya-box.list-style-1`. En `src/styles/native.css` se fija `.bonsai-property-list-card .images-group { flex: 0 0 220px; width: 220px; }` y `.bonsai-property-list-card .images-style { aspect-ratio: 1 / 1; }`; el template ya aporta `width: 100%`, `height: 100%` y `object-fit: cover` a la imagen de `.list-style-1`.
- En `@media (max-width: 575px)` se resetea `.bonsai-property-list-card .images-group { flex: none; width: auto; }` para que la tarjeta apilada del template ocupe el ancho completo; no se redefine `height` de `.images-style`, de modo que la regla del template de `220px` en `max-width: 400px` sigue ganando.
- A 1440 px la columna de imagen queda en 220 px y la imagen en ~220×221 px (relación cuadrada con recorte), coincidiendo con la referencia; las tarjetas `default`/`lg` no cambian y el hover de zoom/overlay del `.homeya-box` sigue aplicando.
- Alternativa descartada: cambiar las imágenes del seed a recortes cuadrados; altera datos y assets cuando el CSS local acotado resuelve la presentación.

### D10. Cobertura explícita de reveals y hover ya existentes

- No se añade CSS de animación para Recommended, Location, Services, Benefit ni Top Properties: los reveals `.wow` y los estados hover ya provienen de `styles.css`/`animate.css` y de `useReveal`.
- `useReveal` mantiene `getAnimationClass` tomando la clase inmediatamente posterior a `wow` en la lista de clases (omitiendo clases locales `bonsai-*`), para que wrappers como `.flat-service.wrap-service.wow.fadeInUpSmall` o `.box-title.style-1.wow.fadeInUpSmall` sigan resolviendo `fadeInUpSmall`; los delays `.2s`/`.4s` y la duración `2000ms` se aplican desde `data-wow-*`.
- La especificación y las tareas de verificación cubren explícitamente estas animaciones para detectar regresiones futuras (clases auxiliares antes de `.wow`, cambios de CSS local o de estructura de tarjetas). Solo si la verificación encuentra una falla se corregirá con cambios locales aditivos en `src/styles/native.css`, nunca editando `public/theme/`.
- Alternativa descartada: duplicar keyframes o transiciones en `native.css`; contradice la copia fiel del template y puede sobrescribir estados hover existentes.

### D11. Inicio limpio de la animación al revelar

- Los nodos `.wow` pendientes llevan `.bonsai-reveal-init` con `opacity: 0` y, mediante `.wow.bonsai-reveal-init { animation-name: none; }`, anulan temporalmente la clase de `animate.css` presente en el markup.
- Motivo: `animate.css` define `animation-name` aunque falte `.animated` (duración 0s); si el navegador crea la animación al montar el DOM, conserva ese origen de tiempo y al añadir `.animated` varios segundos después la animación aparece ya avanzada o terminada. WOW.js evita esto con `animation-name: none` inline y lo restaura al revelar.
- Al revelar se retira `.bonsai-reveal-init`, se añade `.animated`/`.bonsai-revealed` y se aplican `data-wow-delay`/`data-wow-duration`, por lo que la animación arranca en 0 y respeta el retardo configurado.

## Risks / Trade-offs

- **[Medición del ancho con fuentes web tardías]** El ancho máximo podría calcularse antes de cargar la fuente y provocar salto → remedir en `document.fonts.ready` y en `resize`; si la medición es 0, dejar el ancho natural del wrapper.
- **[Loop de Swiper con 5 slides y 5 por vista]** Podría emitir avisos o no crear clones suficientes → usar la misma configuración y vendor que la referencia, y verificar en Firefox que el `transform` avanza y no hay errores de consola; si el vendor faltara, el hook ya degrada sin romper el layout.
- **[Todas las tarjetas se revelan al entrar la sección]** Las slides ocultas horizontalmente se animan antes de ser vistas → es el comportamiento equivalente a WOW.js y evita tarjetas en `opacity: 0`; el retardo escalonado conserva el efecto cascada.
- **[Retirar el slider del hero reduce movimiento en el fold]** Se pierde el fade automático de imágenes → es exactamente lo que hace home-1 de la referencia y la imagen estática mantiene el impacto visual con `background-attachment: fixed`.
- **[Dependencias del efecto `useReveal`]** Cambios posteriores del store re-ejecutan el hook → los nodos ya revelados se excluyen y solo se inicializan los nuevos; los observers se desconectan en cada cleanup.
- **[Carrera de frames en el fade de tabs]** Un `requestAnimationFrame` mal cancelado o aplicar `.show` en el mismo render que `.active` elimina el fade; varios clics rápidos podrían dejar un panel visible equivocado → centralizar la activación, cancelar el frame anterior en cleanup y verificar clic rápido, teclado y movimiento reducido.
- **[Recorte de imágenes horizontales a proporción vertical o cuadrada]** `object-fit: cover` recorta los bordes de los assets `1200×800` → usar recorte centrado y verificar que el sujeto no quede fuera de encuadre; no se modifican assets ni seed.
- **[Reglas responsive de Top Properties]** El CSS aditivo de la columna de 220 px podría pisar el apilado móvil o la altura de 220 px del template → resetear solo `flex`/`width` en `max-width: 575px`, no redefinir `height`, y verificar 360/768/1440 px.
- **[Nombres cruzados de flechas]** Volver a “corregir” `nextEl`/`prevEl` según el nombre del icono re-invierte la dirección → dejar comentario en `useSwiper.ts` y probar ambas flechas en Location y Testimonios.
- **[Clases auxiliares antes de `.wow`]** Si `getAnimationClass` cambia o se agregan utilidades después de `wow`, los reveals podrían quedar con `fadeIn` o sin animación → mantener la búsqueda posterior a `wow` y verificar las cinco secciones.
- **[Animación creada al montar sin `.animated`]** La clase de `animate.css` ya activa `animation-name` con duración 0s antes del reveal; al añadir `.animated` más tarde la animación puede heredar el tiempo transcurrido y aparecer terminada → mantener `animation-name: none` en `.wow.bonsai-reveal-init` y verificar el arranque en tiempo 0 tras esperar varios segundos antes de hacer scroll.
- **[Verificación original ya completada]** La tarea 4.1 validó solo el alcance inicial → la tarea 5.6 debe repetir typecheck, build, validate y la matriz de viewports con los nuevos comportamientos antes de cerrar el cambio.
