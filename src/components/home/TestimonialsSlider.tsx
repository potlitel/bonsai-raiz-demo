import { useSwiper } from '../../hooks/useSwiper';
import type { Review } from '../../types';

interface TestimonialsSliderProps {
  reviews: Review[];
}

const WOW_DELAYS = ['.2s', '.4s', '.6s', '.8s'] as const;

export function TestimonialsSlider({ reviews }: TestimonialsSliderProps) {
  const swiperRef = useSwiper<HTMLDivElement>('testimonial', reviews.length > 0);

  return (
    <section className="flat-section-v3 bg-surface flat-testimonial">
      <div className="cus-layout-1">
        <div className="row align-items-center">
          <div className="col-lg-3">
            <div className="box-title">
              <div className="text-subtitle text-primary">Testimonios</div>
              <h4 className="mt-4">Lo que dicen nuestros clientes</h4>
            </div>
            <p className="text-variant-1 p-16">
              Historias reales de personas que ya cuidan su bonsái en casa, con nuestra asesoría
              incluida en cada envío.
            </p>
            <div className="box-navigation">
              <div className="navigation swiper-nav-next nav-next-testimonial">
                <span className="icon icon-arr-l" />
              </div>
              <div className="navigation swiper-nav-prev nav-prev-testimonial">
                <span className="icon icon-arr-r" />
              </div>
            </div>
          </div>
          <div className="col-lg-9">
            <div
              className="swiper tf-sw-testimonial"
              data-preview-lg="2.6"
              data-preview-md="2"
              data-preview-sm="2"
              data-space="30"
              ref={swiperRef}
            >
              <div className="swiper-wrapper">
                {reviews.map((review, index) => (
                  <div className="swiper-slide" key={review.id}>
                    <div
                      className="box-tes-item wow fadeIn"
                      data-wow-delay={WOW_DELAYS[Math.min(index, WOW_DELAYS.length - 1)]}
                      data-wow-duration="2000ms"
                    >
                      <ul className="list-star" aria-label={`Valoración ${review.rating} de 5`}>
                        {Array.from({ length: 5 }).map((_, index) => (
                          <li key={index} className="icon icon-star" aria-hidden="true" />
                        ))}
                      </ul>
                      <p className="note body-1">“{review.text}”</p>
                      <div className="box-avt d-flex align-items-center gap-12">
                        <div className="avatar avt-60 round">
                          <img
                            src={review.avatar ?? '/theme/images/avatar/avt-5.jpg'}
                            alt={`Retrato de ${review.author}`}
                            width={80}
                            height={80}
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <div className="info">
                          <div className="h7 fw-7">{review.author}</div>
                          <p className="text-variant-1 mt-4">{review.role}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
