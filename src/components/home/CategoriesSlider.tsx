import { Link } from 'react-router';
import { useSwiper } from '../../hooks/useSwiper';
import type { Category, Product } from '../../types';

interface CategoriesSliderProps {
  categories: Category[];
  products: Product[];
}

export function CategoriesSlider({ categories, products }: CategoriesSliderProps) {
  const swiperRef = useSwiper<HTMLDivElement>('location', categories.length > 0);

  return (
    <section className="flat-section-v3 flat-location bg-surface">
      <div className="container-full">
        <div
          className="box-title text-center wow fadeInUpSmall"
          data-wow-delay=".2s"
          data-wow-duration="2000ms"
        >
          <div className="text-subtitle text-primary">Explora categorías</div>
          <h4 className="mt-4">Encuentra tu estilo de bonsái</h4>
        </div>
        <div className="wow fadeInUpSmall" data-wow-delay=".4s" data-wow-duration="2000ms">
          <div
            className="swiper tf-sw-location overlay"
            data-preview-lg="4.1"
            data-preview-md="3"
            data-preview-sm="2"
            data-space="30"
            data-centered="true"
            data-loop="true"
            ref={swiperRef}
          >
            <div className="swiper-wrapper">
              {categories.map((category) => {
                const count = products.filter((product) => product.categoryId === category.id).length;
                return (
                  <div className="swiper-slide" key={category.id}>
                    <Link to={`/catalogo?category=${category.slug}`} className="box-location">
                      <div className="image bonsai-location-media">
                        <img
                          src={category.image}
                          alt={`Bonsáis de la categoría ${category.name}`}
                          width={600}
                          height={400}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <div className="content">
                        <span className="sub-title">{count} bonsáis</span>
                        <h6 className="title">{category.name}</h6>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
            <div className="box-navigation">
              <div className="navigation swiper-nav-next nav-next-location">
                <span className="icon icon-arr-l" />
              </div>
              <div className="navigation swiper-nav-prev nav-prev-location">
                <span className="icon icon-arr-r" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
