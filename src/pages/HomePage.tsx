import { useEffect } from 'react';
import { BenefitsSection } from '../components/home/BenefitsSection';
import { CategoriesSlider } from '../components/home/CategoriesSlider';
import { CollectionSection } from '../components/home/CollectionSection';
import { FeaturedTabs } from '../components/home/FeaturedTabs';
import { HeroSlider } from '../components/home/HeroSlider';
import { NewsSection } from '../components/home/NewsSection';
import { PartnersSlider } from '../components/home/PartnersSlider';
import { ServicesCounters } from '../components/home/ServicesCounters';
import { TeamSection } from '../components/home/TeamSection';
import { TestimonialsSlider } from '../components/home/TestimonialsSlider';
import { useReveal } from '../hooks/useReveal';
import { useStore } from '../state/StoreContext';

export function HomePage() {
  const { status, error, products, categories, reviews, articles, content, settings, retry } = useStore();

  useReveal([status, products, categories, reviews, articles, content]);

  useEffect(() => {
    document.title = `${settings.name} — Bonsáis`;
  }, [settings.name]);

  if (status === 'loading') {
    return (
      <section className="flat-section flat-recommended">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando catálogo de bonsáis…</p>
          </div>
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="flat-section flat-recommended">
        <div className="container">
          <div className="bonsai-notice" role="alert">
            <h1 className="h5 fw-7">No se pudo abrir el almacenamiento local</h1>
            <p>
              Este demo necesita IndexedDB disponible en el navegador para guardar el catálogo y
              tus datos.
            </p>
            <p className="bonsai-notice-detail">{error}</p>
            <button type="button" className="tf-btn primary" onClick={retry}>
              Reintentar
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <HeroSlider />
      <FeaturedTabs products={products} categories={categories} />
      <CategoriesSlider categories={categories} products={products} />
      <ServicesCounters
        services={content?.services ?? []}
        counters={content?.counters ?? []}
      />
      <BenefitsSection benefits={content?.benefits ?? []} />
      <CollectionSection products={products} categories={categories} />
      <TestimonialsSlider reviews={reviews} />
      <TeamSection team={content?.team ?? []} />
      <NewsSection articles={articles} />
      <PartnersSlider partners={content?.partners ?? []} />
    </>
  );
}
