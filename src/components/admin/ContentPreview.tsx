import type { HomeContent } from '../../types';
import type { HomeSectionKey } from '../../lib/homeContent';
import { ContactSupportCard, FooterContactDetails } from '../ContactSupportCard';
import { BenefitsSection } from '../home/BenefitsSection';
import { HeroSlider } from '../home/HeroSlider';
import { PartnersSlider } from '../home/PartnersSlider';
import { ServicesCounters } from '../home/ServicesCounters';
import { TeamSection } from '../home/TeamSection';

interface ContentPreviewProps {
  section: HomeSectionKey;
  content: HomeContent;
  heroSlideIndex: number;
}

const EMPTY_MESSAGES: Partial<Record<HomeSectionKey, string>> = {
  hero: 'Agregá una diapositiva para verla con el diseño del hero.',
  services: 'Agregá un servicio o un contador para ver la sección en la Home.',
  counters: 'Agregá un contador o un servicio para ver la sección en la Home.',
  benefits: 'Agregá un beneficio para verlo en la Home.',
  team: 'Agregá un miembro para ver el equipo en la Home.',
  partners: 'Agregá un socio para verlo en el carrusel de la Home.',
};

function isEmptyPreview(section: HomeSectionKey, content: HomeContent): boolean {
  switch (section) {
    case 'hero':
      return content.hero.length === 0;
    case 'services':
      return content.services.length === 0 && content.counters.length === 0;
    case 'counters':
      return content.services.length === 0 && content.counters.length === 0;
    case 'benefits':
      return content.benefits.length === 0;
    case 'team':
      return content.team.length === 0;
    case 'partners':
      return content.partners.length === 0;
    default:
      return false;
  }
}

export function ContentPreview({
  section,
  content,
  heroSlideIndex,
}: ContentPreviewProps) {
  const slideCount = content.hero.length;
  const safeHeroIndex =
    slideCount === 0 ? 0 : Math.min(Math.max(heroSlideIndex, 0), slideCount - 1);
  const empty = isEmptyPreview(section, content);
  const partnersKey = content.partners
    .map((partner) => `${partner.id}:${partner.name}`)
    .join('|');

  const renderPreview = () => {
    if (empty) {
      return (
        <div className="bonsai-greenhouse-content-preview-empty" role="status">
          <span className="icon icon-images" aria-hidden="true" />
          <p>{EMPTY_MESSAGES[section] ?? 'La sección no tiene elementos para mostrar.'}</p>
        </div>
      );
    }

    switch (section) {
      case 'hero':
        return <HeroSlider slides={content.hero} slideIndex={safeHeroIndex} />;
      case 'services':
      case 'counters':
        return (
          <ServicesCounters
            services={content.services}
            counters={content.counters.map((counter) => ({
              ...counter,
              value: Number.isFinite(counter.value) ? counter.value : 0,
            }))}
            animateCounters={false}
          />
        );
      case 'benefits':
        return <BenefitsSection benefits={content.benefits} />;
      case 'team':
        return <TeamSection team={content.team} />;
      case 'partners':
        return <PartnersSlider key={partnersKey} partners={content.partners} />;
      case 'contact':
        return (
          <div className="bonsai-greenhouse-contact-preview">
            <div className="bonsai-greenhouse-contact-preview-footer">
              <p className="bonsai-greenhouse-contact-preview-label is-light">Footer</p>
              <FooterContactDetails contact={content.contact} />
            </div>
            <div className="bonsai-greenhouse-contact-preview-card">
              <p className="bonsai-greenhouse-contact-preview-label">
                Tarjeta de asesoría en /cuenta
              </p>
              <div className="bonsai-greenhouse-contact-preview-account">
                <ContactSupportCard
                  contact={content.contact}
                  titleId="contentContactPreviewTitle"
                />
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return renderPreview();
}
