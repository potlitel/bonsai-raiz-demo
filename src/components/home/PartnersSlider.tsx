import { useSwiper } from '../../hooks/useSwiper';
import type { PartnerItem } from '../../types';

interface PartnersSliderProps {
  partners: PartnerItem[];
}

export function PartnersSlider({ partners }: PartnersSliderProps) {
  const swiperRef = useSwiper<HTMLDivElement>('partner', partners.length > 0);
  if (partners.length === 0) return null;

  return (
    <section className="flat-section-v4 flat-partner">
      <div className="container">
        <div
          className="wrap-partner swiper tf-sw-partner"
          data-preview-lg="5"
          data-preview-md="4"
          data-preview-sm="3"
          data-space="80"
          ref={swiperRef}
        >
          <div className="swiper-wrapper">
            {partners.map((partner) => (
              <div className="swiper-slide" key={partner.id}>
                <div className="partner-item">
                  <span className="bonsai-partner-logo">{partner.name}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
