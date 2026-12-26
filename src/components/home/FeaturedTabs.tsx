import { useMemo, useState } from 'react';
import { BonsaiCard } from '../BonsaiCard';
import { Tabs } from '../Tabs';
import type { Category, Product } from '../../types';

interface FeaturedTabsProps {
  products: Product[];
  categories: Category[];
}

const ALL_TAB = 'todos';
const MAX_CARDS = 6;

export function FeaturedTabs({ products, categories }: FeaturedTabsProps) {
  const tabs = useMemo(
    () => [{ id: ALL_TAB, label: 'Todos' }, ...categories.map((c) => ({ id: c.slug, label: c.name }))],
    [categories],
  );
  const [active, setActive] = useState<string>(ALL_TAB);

  const featured = useMemo(() => products.filter((product) => product.featured === 1), [products]);
  const categoryById = (id: string) => categories.find((category) => category.id === id);

  const productsForTab = (tabId: string): Product[] => {
    if (tabId === ALL_TAB) return featured.slice(0, MAX_CARDS);
    const category = categories.find((item) => item.slug === tabId);
    if (!category) return [];
    return featured.filter((product) => product.categoryId === category.id).slice(0, MAX_CARDS);
  };

  return (
    <section className="flat-section flat-recommended">
      <div className="container">
        <div className="text-center wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="text-subtitle text-primary">Bonsáis destacados</div>
          <h4 className="mt-4">Recomendados para ti</h4>
        </div>
        <div className="flat-tab-recommended wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <Tabs
            items={tabs}
            activeId={active}
            onChange={setActive}
            ariaLabel="Categorías de bonsáis destacados"
            idPrefix="featured-tabs"
            listClassName="nav-tab-recommended justify-content-center"
            listItemClassName="nav-tab-item"
            tabClassName={(isActive) => `nav-link-item${isActive ? ' active' : ''}`}
            renderTab={(tabProps, item) => (
              <a href={`#tab-${item.id}`} {...tabProps}>
                {item.label}
              </a>
            )}
            panelWrapperClassName="tab-content"
            panelClassName="tab-pane fade active show"
            panelKey={active}
          >
            <div className="row">
              {productsForTab(active).map((product) => (
                <div key={product.id} className="col-xl-4 col-lg-6 col-md-6">
                  <BonsaiCard product={product} category={categoryById(product.categoryId)} />
                </div>
              ))}
            </div>
          </Tabs>
        </div>
      </div>
    </section>
  );
}
