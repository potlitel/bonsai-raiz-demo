import { useEffect, useRef } from 'react';

export interface SwiperInstance {
  destroy: (deleteInstance?: boolean, cleanStyles?: boolean) => void;
  autoplay?: { start: () => void; stop: () => void };
}

export type SwiperConstructor = new (
  target: string | Element,
  options?: Record<string, unknown>,
) => SwiperInstance;

declare global {
  interface Window {
    Swiper?: SwiperConstructor;
  }
}

export type SwiperKind = 'location' | 'testimonial' | 'partner';

function toNumber(value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function buildOptions(kind: SwiperKind, el: HTMLElement): Record<string, unknown> {
  const data = el.dataset;
  const previewLg = toNumber(data.previewLg, 4);
  const previewMd = toNumber(data.previewMd, 3);
  const previewSm = toNumber(data.previewSm, 2);
  const space = toNumber(data.space, 30);
  const loop = data.loop === 'true';
  const centered = data.centered === 'true';

  if (kind === 'location') {
    return {
      autoplay: { delay: 2000, disableOnInteraction: false },
      speed: 2000,
      navigation: {
        clickable: true,
        // En el template .nav-prev-* está en la flecha derecha; mismo cruce que carousel.js.
        nextEl: '.nav-prev-location',
        prevEl: '.nav-next-location',
      },
      slidesPerView: 1,
      loop,
      spaceBetween: space,
      centeredSlides: centered,
      breakpoints: {
        600: { slidesPerView: previewSm, spaceBetween: 20, centeredSlides: false },
        991: { slidesPerView: previewMd, spaceBetween: 20, centeredSlides: false },
        1520: { slidesPerView: previewLg, spaceBetween: space },
      },
    };
  }

  if (kind === 'testimonial') {
    return {
      slidesPerView: 1,
      spaceBetween: space,
      navigation: {
        clickable: true,
        // En el template .nav-prev-* está en la flecha derecha; mismo cruce que carousel.js.
        nextEl: '.nav-prev-testimonial',
        prevEl: '.nav-next-testimonial',
      },
      breakpoints: {
        768: { slidesPerView: previewSm, spaceBetween: 20 },
        991: { slidesPerView: previewMd, spaceBetween: 20 },
        1550: { slidesPerView: previewLg, spaceBetween: space },
      },
    };
  }

  // partner
  return {
    autoplay: { delay: 0, disableOnInteraction: false, pauseOnMouseEnter: true },
    slidesPerView: 2,
    loop: true,
    spaceBetween: 30,
    speed: 3000,
    breakpoints: {
      450: { slidesPerView: previewSm, spaceBetween: 30 },
      768: { slidesPerView: previewMd, spaceBetween: 30 },
      992: { slidesPerView: previewLg, spaceBetween: space },
    },
  };
}

/**
 * Crea una instancia de Swiper vendor del template.
 * Lee data-preview-lg|md|sm, data-space, data-loop y data-centered del markup
 * para replicar las opciones de js/carousel.js. Si window.Swiper no existe,
 * los slides quedan visibles en fila sin lanzar errores.
 */
export function useSwiper<T extends HTMLElement = HTMLDivElement>(
  kind: SwiperKind,
  ready = true,
) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    const SwiperCtor = window.Swiper;
    if (!ready || !el || typeof SwiperCtor !== 'function') return;

    const swiper = new SwiperCtor(el, buildOptions(kind, el));

    const handlePointerEnter = () => {
      try {
        swiper.autoplay?.stop();
      } catch {
        // Autoplay puede no estar disponible en una instancia degradada.
      }
    };
    const handlePointerLeave = () => {
      try {
        swiper.autoplay?.start();
      } catch {
        // Autoplay puede no estar disponible en una instancia degradada.
      }
    };

    if (kind === 'partner') {
      el.addEventListener('pointerenter', handlePointerEnter);
      el.addEventListener('pointerleave', handlePointerLeave);
    }

    return () => {
      if (kind === 'partner') {
        el.removeEventListener('pointerenter', handlePointerEnter);
        el.removeEventListener('pointerleave', handlePointerLeave);
      }
      try {
        swiper.destroy(true, true);
      } catch {
        // La instancia pudo ser destruida por Swiper.
      }
    };
  }, [kind, ready]);

  return ref;
}
