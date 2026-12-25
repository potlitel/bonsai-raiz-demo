import { useRotatingWords } from '../../hooks/useRotatingWords';
import { useStore } from '../../state/StoreContext';
import { SearchForm } from './SearchForm';

const FALLBACK_WORD = 'Bonsái ideal';

export function HeroSlider() {
  const { content, categories } = useStore();
  const hero = content?.hero ?? [];
  const first = hero[0];
  const title = first?.title ?? 'Encuentra tu';
  const subtitle =
    first?.subtitle ??
    'Bonsáis cultivados con calma y enviados con cuidado. Explora ejemplares únicos y recibe asesoría en cada paso.';
  const highlights = hero
    .map((slide) => slide.highlight)
    .filter((word): word is string => Boolean(word));
  const words = highlights.length > 0 ? highlights : [first?.highlight || FALLBACK_WORD];
  const { activeIndex, wrapperRef } = useRotatingWords(words);
  const backgroundImage = first?.image ? `url("${first.image}")` : undefined;

  return (
    <section className="flat-slider home-1" style={{ backgroundImage }}>
      <div className="container relative">
        <div className="row">
          <div className="col-lg-12">
            <div className="slider-content">
              <div className="heading text-center">
                <h1 className="text-white animationtext slide">
                  {title}{' '}
                  <span className="tf-text s1 cd-words-wrapper" ref={wrapperRef}>
                    {words.map((word, index) => (
                      <span
                        key={`${index}-${word}`}
                        className={index === activeIndex ? 'item-text is-visible' : 'item-text is-hidden'}
                      >
                        {word}
                      </span>
                    ))}
                  </span>
                </h1>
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
