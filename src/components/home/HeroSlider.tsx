import { useEffect, useState } from 'react';
import { useRotatingWords } from '../../hooks/useRotatingWords';
import { useStore } from '../../state/StoreContext';
import type { HeroSlide } from '../../types';
import { SearchForm } from './SearchForm';

const FALLBACK_WORD = 'Bonsái ideal';
const AUTO_ADVANCE_MS = 6000;

interface HeroSliderProps {
  /**
   * Permite a la vista previa administrativa mostrar el borrador local con el
   * mismo diseño y comportamiento que la Home pública.
   */
  slides?: HeroSlide[];
  /** Diapositiva fija para la vista previa; en la Home pública se omite. */
  slideIndex?: number;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function HeroSlider({ slides, slideIndex }: HeroSliderProps = {}) {
  const { content, categories } = useStore();
  const hero = slides ?? content?.hero ?? [];
  const isPreview = slideIndex !== undefined;
  const [currentIndex, setCurrentIndex] = useState(0);

  const heroKey = hero
    .map((slide) => `${slide.id}\u0000${slide.image}\u0000${slide.title}\u0000${slide.highlight}\u0000${slide.subtitle}`)
    .join('\u0001');

  useEffect(() => {
    setCurrentIndex(0);
  }, [heroKey]);

  useEffect(() => {
    if (isPreview || hero.length <= 1 || prefersReducedMotion()) return undefined;
    const timer = window.setInterval(() => {
      setCurrentIndex((index) => (index + 1) % hero.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [hero.length, heroKey, isPreview]);

  const activeIndex =
    hero.length === 0
      ? -1
      : isPreview
        ? Math.min(Math.max(slideIndex, 0), hero.length - 1)
        : currentIndex % hero.length;
  const active = activeIndex >= 0 ? hero[activeIndex] : undefined;

  const title = active?.title ?? 'Encuentra tu';
  const subtitle =
    active?.subtitle ??
    'Bonsáis cultivados con calma y enviados con cuidado. Explora ejemplares únicos y recibe asesoría en cada paso.';
  const highlights = hero
    .map((slide) => slide.highlight)
    .filter((word): word is string => Boolean(word));
  const words = isPreview
    ? [active?.highlight || FALLBACK_WORD]
    : highlights.length > 0
      ? highlights
      : [active?.highlight || FALLBACK_WORD];
  const { activeIndex: activeWordIndex, wrapperRef } = useRotatingWords(words);
  const backgroundImage = active?.image ? `url("${active.image}")` : undefined;

  // La imagen del hero es fondo CSS: la precargamos con prioridad alta.
  useEffect(() => {
    if (!active?.image) return undefined;
    let link = document.head.querySelector<HTMLLinkElement>('#bonsai-hero-preload');
    if (!link) {
      link = document.createElement('link');
      link.id = 'bonsai-hero-preload';
      link.setAttribute('rel', 'preload');
      link.setAttribute('as', 'image');
      document.head.appendChild(link);
    }
    link.setAttribute('href', active.image);
    link.setAttribute('fetchpriority', 'high');
    return () => {
      link?.remove();
    };
  }, [active?.image]);
  // En la Home es el único h1; en la vista previa del admin debe ser h2.
  const Heading = isPreview ? 'h2' : 'h1';

  return (
    <section
      className="flat-slider home-1"
      style={{
        backgroundImage,
        backgroundAttachment: isPreview ? 'scroll' : undefined,
      }}
    >
      {active?.alt && <span className="visually-hidden">{active.alt}</span>}
      <div className="container relative">
        <div className="row">
          <div className="col-lg-12">
            <div className="slider-content">
              <div className="heading text-center">
                <Heading className="text-white animationtext slide">
                  {title}{' '}
                  <span className="tf-text s1 cd-words-wrapper" ref={wrapperRef}>
                    {words.map((word, index) => (
                      <span
                        key={`${index}-${word}`}
                        className={
                          index === activeWordIndex ? 'item-text is-visible' : 'item-text is-hidden'
                        }
                      >
                        {word}
                      </span>
                    ))}
                  </span>
                </Heading>
                <p
                  className="subtitle text-white body-1 wow fadeIn"
                  data-wow-delay=".8s"
                  data-wow-duration="2000ms"
                >
                  {subtitle}
                </p>
              </div>
              <SearchForm categories={categories} />
            </div>
          </div>
        </div>
      </div>
      <div className="overlay" />
    </section>
  );
}
