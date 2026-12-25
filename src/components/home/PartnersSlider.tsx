import { useSwiper } from '../../hooks/useSwiper';
import type { PartnerItem } from '../../types';

interface PartnersSliderProps {
  partners: PartnerItem[];
}

function PartnerIcon({ id }: { id: string }) {
  let glyph;
  switch (id) {
    case 'par-1':
      // Vivero Andino: brote
      glyph = (
        <>
          <path d="M12 21v-8" />
          <path d="M12 13C12 9.7 9.3 7 6 7c0 3.3 2.7 6 6 6Z" />
          <path d="M12 15c0-2.8 2.2-5 5-5 0 2.8-2.2 5-5 5Z" />
          <path d="M8 21h8" />
        </>
      );
      break;
    case 'par-2':
      // Cerámica Hiro: vasija
      glyph = (
        <>
          <path d="M8 3.5h8l-1 5.5H9L8 3.5Z" />
          <path d="M9 9c0 4.8-1 7-2.5 9.2C8 19.7 9.9 20.5 12 20.5s4-.8 5.5-2.3C16 16 15 13.8 15 9" />
          <path d="M10 14h4" />
        </>
      );
      break;
    case 'par-3':
      // Envíos Verdes: camión de reparto
      glyph = (
        <>
          <path d="M3.5 6.5h10v10h-10z" />
          <path d="M13.5 9.5h3.6l3.4 3.2v3.8h-7V9.5Z" />
          <circle cx="7.5" cy="18.5" r="1.8" />
          <circle cx="17" cy="18.5" r="1.8" />
          <path d="M9.3 18.5h5.9" />
        </>
      );
      break;
    case 'par-4':
      // Sustrato Natural: capas de sustrato
      glyph = (
        <>
          <path d="M3.5 8.5c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 5 0" />
          <path d="M3.5 13c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 5 0" />
          <path d="M3.5 17.5c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 5 0" />
        </>
      );
      break;
    case 'par-5':
      // Asociación Bonsái: bonsái en maceta
      glyph = (
        <>
          <path d="M7.5 20h9l-1-3.5h-7L7.5 20Z" />
          <path d="M12 16.5V10" />
          <path d="M12 11c-2.4 0-4-1.6-4-4 2.4 0 4 1.6 4 4Z" />
          <path d="M12 9.5c0-2.2 1.4-3.7 3.8-3.7 0 2.2-1.4 3.7-3.8 3.7Z" />
          <path d="M12 13c2.3 0 3.9 1.1 4.2 3-2.3.3-3.9-.8-4.2-3Z" />
        </>
      );
      break;
    default:
      glyph = <path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" />;
  }

  return (
    <svg
      className="bonsai-partner-icon"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {glyph}
    </svg>
  );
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
                  <span className="bonsai-partner-logo">
                    <PartnerIcon id={partner.id} />
                    {partner.name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
