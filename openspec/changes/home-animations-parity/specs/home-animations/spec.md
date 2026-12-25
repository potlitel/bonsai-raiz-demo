# Spec Delta

## Purpose

Definir el comportamiento de animación, movimiento y presentación del home para que replique fielmente las animaciones del template Homzen (título rotativo, hero estático, marquee de partners, revelado al scroll, fade de categorías, proporciones y navegación de carruseles y reveals/hover de Recommended, Location, Services, Benefit y Top Properties) sin librerías externas y respetando `prefers-reduced-motion`.

## ADDED Requirements

### Requirement: Título rotativo del hero

El título del hero SHALL mostrar el prefijo de `content.hero` y las palabras `highlight` de todas sus entradas como `.item-text` dentro de `.cd-words-wrapper`, alternando `.is-visible` e `.is-hidden` cada 2500 ms con la animación slide del CSS del template. El wrapper SHALL fijar su ancho al texto más largo y, con `prefers-reduced-motion: reduce`, SHALL mostrar solo la primera palabra sin rotar.

#### Scenario: Rotación cíclica de tres palabras

- **WHEN** el home carga con 3 `highlight` en `content.hero`
- **THEN** hay exactamente un `.item-text.is-visible` y dos `.item-text.is-hidden`
- **AND** tras 2500 ms la palabra activa pasa a la siguiente y el ciclo continúa
- **AND** el ancho de `.cd-words-wrapper` coincide con el ancho de la palabra más larga

#### Scenario: Movimiento reducido

- **WHEN** el navegador tiene `prefers-reduced-motion: reduce`
- **THEN** solo la primera palabra queda visible
- **AND** la palabra activa no cambia después de 2500 ms

#### Scenario: Una sola palabra

- **WHEN** `content.hero` solo aporta un `highlight`
- **THEN** esa palabra queda visible y no se programa rotación

### Requirement: Hero home-1 con fondo estático

La sección del hero SHALL conservar la estructura `.flat-slider.home-1` con `.overlay` y fondo estático `cover` con `background-attachment: fixed` tomado de la imagen de portada de `content.hero`. El hero SHALL NOT renderizar un carrusel `.tf-sw-hero` ni inicializar una instancia de Swiper para sus imágenes.

#### Scenario: Carga del hero sin slider de imágenes

- **WHEN** el home carga con `content.hero` no vacío
- **THEN** `.flat-slider.home-1` muestra como fondo la imagen del primer slide con `background-attachment: fixed` y `.overlay` presente
- **AND** no existe ningún elemento `.tf-sw-hero` en el DOM ni una instancia de Swiper asociada al hero

### Requirement: Marquee continuo de partners

El carrusel `.tf-sw-partner` SHALL inicializarse con Swiper con `loop: true`, `speed: 3000`, `autoplay.delay: 0` y las vistas previas responsivas del template, con independencia de que haya 5 partners y `preview-lg=5`. El autoplay SHALL pausarse al entrar el puntero en el carrusel y reanudarse al salir.

#### Scenario: Desplazamiento continuo con cinco partners

- **WHEN** el home carga en 1440 px con los 5 partners de `content.partners`
- **THEN** el wrapper de `.tf-sw-partner` cambia su `transform` de forma continua y el índice real avanza en bucle
- **AND** no aparecen errores en consola

#### Scenario: Pausa y reanudación al pasar el puntero

- **WHEN** el puntero entra en `.tf-sw-partner`
- **THEN** el autoplay se detiene y el desplazamiento se pausa
- **AND** al salir el puntero el autoplay se reanuda

#### Scenario: Vistas previas responsivas

- **WHEN** el viewport es 360, 768 o 1440 px
- **THEN** el carrusel muestra las vistas previas y separación declaradas en `data-preview-sm`, `data-preview-md`, `data-preview-lg` y `data-space` sin romper el layout

### Requirement: Revelado de tarjetas dentro de carruseles

Los elementos `.wow` dentro de contenedores Swiper SHALL revelarse cuando su carrusel entre en viewport por posición vertical, aunque la diapositiva esté recortada horizontalmente, aplicando la animación de `animate.css` y el retardo `data-wow-delay`. Las tarjetas ya reveladas MUST NOT volver a ocultarse cuando se actualice el store.

#### Scenario: Testimonios fuera del recorte horizontal

- **WHEN** el usuario desplaza la sección de testimonios a viewport con 4 reseñas destacadas
- **THEN** las 4 `.box-tes-item` pierden `.bonsai-reveal-init` y alcanzan opacidad 1, incluidas las diapositivas 3 y 4
- **AND** la animación de entrada se ejecuta con su retardo configurado

#### Scenario: Navegación posterior del carrusel

- **WHEN** el usuario pulsa siguiente o anterior en `.tf-sw-testimonial` después del revelado
- **THEN** todas las tarjetas visibles permanecen con opacidad 1

#### Scenario: Movimiento reducido

- **WHEN** el navegador tiene `prefers-reduced-motion: reduce`
- **THEN** todos los elementos `.wow` son visibles de inmediato sin animación
- **AND** ninguno queda con opacidad 0 por `.bonsai-reveal-init`

### Requirement: Retardos escalonados de testimonios

Las tarjetas `.box-tes-item` de testimonios SHALL declarar retardos de entrada escalonados de 0.2 s por índice (`0.2s`, `0.4s`, `0.6s`, `0.8s` para las cuatro primeras), replicando el efecto cascada de WOW.js, sin anidar un `.wow` adicional en el `.swiper-slide`.

#### Scenario: Cascada de cuatro tarjetas

- **WHEN** las 4 tarjetas de testimonios se revelan al scroll
- **THEN** su `animation-delay` computado es 0.2 s, 0.4 s, 0.6 s y 0.8 s respectivamente
- **AND** cada tarjeta tiene un único `.wow` en su propio elemento

### Requirement: Transición de categoría en Recommended For You

Al cambiar la categoría activa en `.flat-recommended`, el panel entrante `.tab-pane.fade` SHALL recibir `.active` sin `.show` y luego `.show` en un frame posterior para transicionar su opacidad a 1 en `0.15s linear`, mientras el saliente queda oculto. La carga inicial SHALL mostrar `.active.show` sin fade, la activación por teclado SHALL compartir la transición y `prefers-reduced-motion: reduce` SHALL hacer el cambio inmediato.

#### Scenario: Fade al cambiar de categoría

- **WHEN** el usuario activa otra pestaña de categoría en `.flat-recommended` mediante clic
- **THEN** el panel entrante tiene `.active` sin `.show` y opacidad computada 0 en el frame inicial del cambio
- **AND** en un frame posterior recibe `.show` y su opacidad transiciona a 1 con duración `0.15s` y timing `linear`
- **AND** el panel anterior pierde `.active` y queda con `display: none`

#### Scenario: Carga inicial y activación por teclado

- **WHEN** el home carga en Recommended o el usuario activa una pestaña con flechas, Home o End
- **THEN** el panel inicial tiene `.active.show` y opacidad 1 sin fade de entrada
- **AND** la pestaña activada por teclado ejecuta el mismo fade y conserva los atributos ARIA y el foco correspondientes

#### Scenario: Cambios rápidos y movimiento reducido

- **WHEN** el usuario cambia de categoría varias veces en rápida sucesión o tiene `prefers-reduced-motion: reduce`
- **THEN** al estabilizarse solo el panel de la pestaña activa final queda visible con opacidad 1 y `.active.show`
- **AND** con movimiento reducido el cambio no muestra transición de opacidad

### Requirement: Imagen vertical en Our Location For You

Cada imagen dentro de `.box-location` SHALL renderizarse con proporción vertical `440 / 587` y `object-fit: cover`, ocupando el ancho de la tarjeta sin deformación en viewports de 360, 768 y 1440 px. El hover de `.box-location` SHALL conservar la transición de 0.6 s del CSS del template (contenido blanco, textos oscuros y overlay inferior oculto) y el autoplay, `loop` y `centeredSlides` del carrusel SHALL mantenerse.

#### Scenario: Proporción vertical en los tres viewports

- **WHEN** el home muestra `.flat-location` en 360, 768 y 1440 px
- **THEN** la imagen de cada `.box-location` mantiene una relación ancho/alto equivalente a `440 / 587` (tolerancia ±2 %)
- **AND** a 1440 px la tarjeta rinde aproximadamente 466,67×622,58 px (3 por vista), igual que la referencia, sin deformar la imagen
- **AND** no aparece scroll horizontal

#### Scenario: Hover y overlays de Location

- **WHEN** el puntero entra en una `.box-location`
- **THEN** `.content` transiciona a fondo blanco y los textos a los colores de hover en 0.6 s
- **AND** el pseudo-elemento `::after` de la tarjeta baja su opacidad a 0
- **AND** las diapositivas no vecinas conservan su overlay del template

### Requirement: Navegación direccional de carruseles en espejo

`useSwiper` SHALL mapear la navegación de Location y testimonios igual que `js/carousel.js`: `.nav-prev-location` y `.nav-prev-testimonial` SHALL actuar como `nextEl`, y `.nav-next-location` y `.nav-next-testimonial` SHALL actuar como `prevEl`. El autoplay, `loop`, `centeredSlides` y los breakpoints existentes SHALL conservarse.

#### Scenario: Flechas de Location

- **WHEN** el usuario pulsa `.nav-prev-location` (icono de flecha derecha) en `.tf-sw-location`
- **THEN** el carrusel avanza a la diapositiva siguiente en sentido de avance, de forma cíclica por `loop: true`
- **AND** al pulsar `.nav-next-location` (icono de flecha izquierda) retrocede a la diapositiva anterior

#### Scenario: Flechas de testimonios

- **WHEN** el usuario pulsa `.nav-prev-testimonial` (icono de flecha derecha) en `.tf-sw-testimonial` desde una posición con siguiente disponible
- **THEN** el carrusel avanza a la diapositiva siguiente
- **AND** al pulsar `.nav-next-testimonial` (icono de flecha izquierda) retrocede a la anterior
- **AND** no aparecen errores en consola

### Requirement: Miniatura cuadrada de lista en Top Properties

La variante `list` de `BonsaiCard` usada en `.flat-property` SHALL presentar su imagen en una columna de 220 px con proporción cuadrada y `object-fit: cover` a 1440 px, replicando las miniaturas `220×220` de la referencia. En `max-width: 575px` la tarjeta SHALL apilarse con la imagen a ancho completo y a `max-width: 400px` SHALL conservar la altura de 220 px definida por el template, sin deformar la imagen.

#### Scenario: Tarjeta de lista en escritorio

- **WHEN** el home muestra `.flat-property` en 1440 px
- **THEN** cada `.homeya-box.list-style-1` presenta su `.images-group` con ancho computado de 220 px
- **AND** la imagen mide aproximadamente 220×220 px con recorte `object-fit: cover`
- **AND** el contenido ocupa el resto del ancho de la tarjeta y el hover de zoom/overlay del `.homeya-box` sigue funcionando

#### Scenario: Tarjeta de lista en móvil

- **WHEN** el home muestra `.flat-property` en 360 px
- **THEN** la tarjeta `.homeya-box.list-style-1` se apila en bloque con la imagen a ancho completo de la tarjeta
- **AND** la imagen conserva la altura de 220 px del template sin deformarse
- **AND** las variantes `default` y `lg` de `BonsaiCard` no cambian su presentación

### Requirement: Revelado de `.wow` en Recommended, Location, Services, Benefit y Top Properties

Los elementos `.wow` de Recommended, Location, Services, Benefit y Top Properties SHALL revelarse al entrar en viewport con la clase de animación posterior a `wow`, aplicando `data-wow-delay`/`data-wow-duration` y opacidad 1. Una actualización del store MUST NOT volver a ocultarlos y con `prefers-reduced-motion: reduce` SHALL ser visibles de inmediato.

#### Scenario: Wrappers con utilidades antes de `.wow`

- **WHEN** el usuario desplaza las cinco secciones a viewport
- **THEN** `.box-title.style-1.wow.fadeInUpSmall`, `.flat-service.wrap-service.wow.fadeInUpSmall`, `.wrap-benefit.wow.fadeInUpSmall`, los títulos `.wow.fadeInUpSmall` y los contenedores `.box-left.wow.fadeInLeftSmall` / `.box-right.wow.fadeInRightSmall` reciben `.animated` con la clase de animación posterior a `wow`
- **AND** cada elemento alcanza opacidad 1 con el retardo `data-wow-delay` (`.2s` o `.4s`) y duración `2000ms` declarados
- **AND** un cambio del store no vuelve a aplicar `.bonsai-reveal-init` a esos nodos

#### Scenario: Movimiento reducido en las cinco secciones

- **WHEN** el navegador tiene `prefers-reduced-motion: reduce`
- **THEN** todos los `.wow` de las cinco secciones son visibles de inmediato sin animación
- **AND** ninguno queda con opacidad 0

### Requirement: Inicio de animación al revelar `.wow` pendientes

Mientras un elemento `.wow` está pendiente con `.bonsai-reveal-init`, su `animation-name` SHALL ser `none` para que la animación de `animate.css` arranque en tiempo 0 al revelarse.

#### Scenario: Elemento pendiente varios segundos

- **WHEN** un elemento `.wow` permanece pendiente más tiempo que su duración configurada antes de entrar en viewport
- **THEN** al retirar `.bonsai-reveal-init`, añadir `.animated` y aplicar `data-wow-delay`/`data-wow-duration`, la animación arranca en tiempo 0 y permanece en opacidad 0 durante el retardo
- **AND** no aparece ya avanzada o terminada por haber tenido `animation-name` activo desde el montaje

### Requirement: Hover de Recommended, Location, Services, Benefit y Top Properties

Las cinco secciones SHALL conservar los efectos hover definidos por el CSS del template sin nuevas animaciones que los sobrescriban: zoom y overlay en tarjetas de propiedades, transición de tarjeta de Location, giro de iconos y subrayado/enlace animado en Services, y giro de icono en Benefit.

#### Scenario: Hover en tarjetas de Recommended y Top Properties

- **WHEN** el puntero entra en un `.homeya-box` de Recommended o Top Properties
- **THEN** `.images-group::after` alcanza opacidad 1 y `.images-style img` escala a `1.05` con transición de 0.3 s
- **AND** las variantes `default`, `lg` y `list` mantienen el efecto

#### Scenario: Hover en Services

- **WHEN** el puntero entra en un `.box-service`
- **THEN** el icono de `.icon-box .icon` inicia la rotación `rotateY(360deg)` con transición de 0.8 s
- **AND** el enlace `.btn-view.style-1` muestra su subrayado y la animación `link-icon` de 0.3 s

#### Scenario: Hover en Benefit

- **WHEN** el puntero entra en un `.box-benefit`
- **THEN** el icono de `.icon-box .icon` rota a `rotateY(180deg)` con transición de 0.8 s
