# Proposal

## Why

El home de `bonsai-demo` ya reproduce las secciones, el markup y los estilos del template Homzen, pero la comparación en navegador con la referencia detectó brechas de animación que rompen la regla de copia fiel tipo espejo: el título del hero no rota sus palabras, el marquee de partners queda congelado y las tarjetas de testimonios fuera del viewport horizontal pueden permanecer ocultas. Además, el hero local introduce un slider de imágenes que el home-1 de la referencia no tiene.

La revisión ampliada de las secciones restantes detectó brechas adicionales: el cambio de categoría de Recommended no reproduce el fade de los paneles `.tab-pane.fade`; las imágenes de Location usan el asset horizontal `1200×800` en lugar de la proporción vertical `440×587` de la referencia; las flechas de los carruseles de Location y testimonios tienen `nextEl`/`prevEl` invertidos respecto a `js/carousel.js`; y las tarjetas de lista de Top Properties muestran las imágenes horizontales de catálogo en una columna demasiado ancha en vez de la miniatura cuadrada `220×220`. Las animaciones de entrada de Recommended, Location, Services, Benefit y Top Properties dependen de clases `.wow` precedidas por utilidades y de CSS del template; su revelado y sus efectos hover deben quedar cubiertos de forma explícita para evitar regresiones.

Corregir estas diferencias ahora, antes de cerrar la Fase 1, restaura la fidelidad visual y de movimiento del template y evita contenido invisible o interacciones fuera de espejo.

## What Changes

- Añadir la rotación del título del hero con el markup original `.animationtext.slide` / `.cd-words-wrapper` / `.item-text`: palabras tomadas de los `highlight` de `content.hero`, alternando `.is-visible` / `.is-hidden` cada 2500 ms y fijando el ancho del wrapper al texto más largo.
- Eliminar el slider de imágenes extra `.tf-sw-hero` del hero y volver al fondo estático de `.flat-slider.home-1` con la imagen de portada de `content.hero`, `background-attachment: fixed` y `.overlay` del template.
- Convertir el carrusel `.tf-sw-partner` en un marquee continuo equivalente a `carousel.js` (`loop: true`, `autoplay.delay: 0`, `speed: 3000`, pausa al pasar el ratón y reanudación al salir), sin depender de la cantidad de partners.
- Corregir el revelado de elementos `.wow` dentro de carruseles Swiper para que se animen al entrar verticalmente su contenedor en viewport, sin quedar bloqueados por el recorte horizontal; aplicar retardos escalonados a las tarjetas de testimonios y no volver a ocultar tarjetas ya reveladas.
- Reproducir el fade de 0.15 s al cambiar de categoría en `FeaturedTabs`: el panel entrante arranca con `.tab-pane.fade.active` en opacidad 0 y recibe `.show` en un frame posterior para transicionar a opacidad 1; la carga inicial muestra el panel activo con `.active.show` sin parpadeo y `prefers-reduced-motion` lo vuelve inmediato.
- Aplicar proporción vertical `440:587` con `object-fit: cover` a las imágenes de `CategoriesSlider` mediante una clase local aditiva en `native.css`, sin modificar seed ni assets.
- Alinear la navegación de `useSwiper` con `carousel.js` en las ramas `location` y `testimonial` (`nextEl` en `.nav-prev-*` y `prevEl` en `.nav-next-*`), conservando autoplay, loop y breakpoints.
- Ajustar la variante `list` de `BonsaiCard` usada en `CollectionSection` a una imagen cuadrada de ~220×220 en una columna de 220 px con `object-fit: cover`, con fallback responsive a ancho completo en `max-width: 575px`, mediante clases locales aditivas y sin tocar el seed.
- Cubrir explícitamente con requisitos y verificación los reveals `.wow` con clases auxiliares y los efectos hover de Recommended, Location, Services, Benefit y Top Properties, manteniendo intacto el CSS del template.
- Retirar los estilos aditivos `.bonsai-hero-slider` que dejan de usarse y conservar el resto del CSS del template sin modificaciones.
- **Fuera de alcance**: timing del preloader y valores/timing de contadores (brechas P3), resto de páginas y cambios en datos semilla, rutas o IndexedDB.

## Capabilities

### New Capabilities

- `home-animations`: comportamiento de animación y movimiento del home (título rotativo, fondo estático del hero, marquee de partners, revelado de tarjetas en carruseles, fade de categorías, proporciones de imágenes de Location y Top Properties, navegación de carruseles y reveals/hover de las secciones restantes) fiel al template Homzen y compatible con `prefers-reduced-motion`.

### Modified Capabilities

- Ninguna. Las capacidades de `port-home-theme` aún no están consolidadas en `openspec/specs/`.

## Impact

- `src/components/home/HeroSlider.tsx`, `src/components/home/TestimonialsSlider.tsx` y `src/pages/HomePage.tsx` si cambia el cableado de reveals.
- `src/components/home/FeaturedTabs.tsx`, `src/components/home/CategoriesSlider.tsx` y `src/components/BonsaiCard.tsx` (variante `list`) para fade de categorías, proporción de imágenes y tarjetas de lista.
- `src/hooks/useSwiper.ts` (configuración de partner, retiro del tipo `hero` y mapeo de navegación de Location y testimonios) y `src/hooks/useReveal.ts` (revelado de `.wow` en carruseles y con clases auxiliares).
- Nuevo hook de rotación de palabras en `src/hooks/` y ajustes mínimos en `src/styles/native.css` (clases locales aditivas para proporciones de imágenes).
- Sin dependencias nuevas, sin cambios en `public/theme/` (CSS/JS del template) ni en el seed o esquema de IndexedDB.
