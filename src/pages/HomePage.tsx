import { ErrorState, LoadingState } from '../components/PageStates';
import { BenefitsSection } from '../components/home/BenefitsSection';
import { CategoriesSlider } from '../components/home/CategoriesSlider';
import { CollectionSection } from '../components/home/CollectionSection';
import { ContactSection } from '../components/home/ContactSection';
import { FeaturedTabs } from '../components/home/FeaturedTabs';
import { HeroSlider } from '../components/home/HeroSlider';
import { NewsSection } from '../components/home/NewsSection';
import { PartnersSlider } from '../components/home/PartnersSlider';
import { ServicesCounters } from '../components/home/ServicesCounters';
import { TeamSection } from '../components/home/TeamSection';
import { TestimonialsSlider } from '../components/home/TestimonialsSlider';
import { useReveal } from '../hooks/useReveal';
import { usePageMeta } from '../seo/usePageMeta';
import { useStore } from '../state/StoreContext';

export function HomePage() {
  const { status, error, products, categories, reviews, articles, content, retry } = useStore();

  useReveal([status, products, categories, reviews, articles, content]);

  usePageMeta({
    description:
      'Bonsái & Raíz: bonsáis cultivados con calma, envío protegido y guías de cuidado. Demo local de tienda de bonsáis.',
    path: '/',
  });

  if (status === 'loading') {
    return (
      <section className="flat-section flat-recommended">
        <div className="container">
          <LoadingState message="Cargando catálogo de bonsáis…" />
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section className="flat-section flat-recommended">
        <div className="container">
          <ErrorState
            headingLevel="h1"
            title="No se pudo abrir el almacenamiento local"
            message="Este demo necesita IndexedDB disponible en el navegador para guardar el catálogo y tus datos."
            detail={error}
            onRetry={retry}
          />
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
      <ContactSection />
    </>
  );
}
