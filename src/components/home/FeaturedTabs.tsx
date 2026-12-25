import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { BonsaiCard } from '../BonsaiCard';
import type { Category, Product } from '../../types';

interface FeaturedTabsProps {
  products: Product[];
  categories: Category[];
}

const ALL_TAB = 'todos';
const MAX_CARDS = 6;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function FeaturedTabs({ products, categories }: FeaturedTabsProps) {
  const tabs = useMemo(
    () => [{ id: ALL_TAB, name: 'Todos' }, ...categories.map((c) => ({ id: c.slug, name: c.name }))],
    [categories],
  );
  const [active, setActive] = useState(ALL_TAB);
  const [shown, setShown] = useState(ALL_TAB);
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    if (active === shown) return;
    const frame = requestAnimationFrame(() => setShown(active));
    return () => cancelAnimationFrame(frame);
  }, [active, shown]);

  const activate = (tabId: string) => {
    if (tabId === active) return;
    setActive(tabId);
    if (prefersReducedMotion()) setShown(tabId);
  };

  const featured = useMemo(() => products.filter((product) => product.featured === 1), [products]);
  const categoryById = (id: string) => categories.find((category) => category.id === id);

  const productsForTab = (tabId: string): Product[] => {
    if (tabId === ALL_TAB) return featured.slice(0, MAX_CARDS);
    const category = categories.find((item) => item.slug === tabId);
    if (!category) return [];
    return featured.filter((product) => product.categoryId === category.id).slice(0, MAX_CARDS);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    activate(tabs[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="flat-section flat-recommended">
      <div className="container">
        <div className="text-center wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <div className="text-subtitle text-primary">Bonsáis destacados</div>
          <h4 className="mt-4">Recomendados para ti</h4>
        </div>
        <div className="flat-tab-recommended wow fadeInUpSmall" data-wow-delay=".2s" data-wow-duration="2000ms">
          <ul
            className="nav-tab-recommended justify-content-center"
            role="tablist"
            aria-label="Categorías de bonsáis destacados"
          >
            {tabs.map((tab, index) => (
              <li className="nav-tab-item" role="presentation" key={tab.id}>
                <a
                  href={`#tab-${tab.id}`}
                  className={`nav-link-item${active === tab.id ? ' active' : ''}`}
                  role="tab"
                  id={`tab-btn-${tab.id}`}
                  aria-selected={active === tab.id}
                  aria-controls={`tab-${tab.id}`}
                  tabIndex={active === tab.id ? 0 : -1}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  onClick={(event) => {
                    event.preventDefault();
                    activate(tab.id);
                  }}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                >
                  {tab.name}
                </a>
              </li>
            ))}
          </ul>
          <div className="tab-content">
            {tabs.map((tab) => (
              <div
                className={`tab-pane fade${
                  active === tab.id ? ` active${shown === tab.id ? ' show' : ''}` : ''
                }`}
                id={`tab-${tab.id}`}
                role="tabpanel"
                aria-labelledby={`tab-btn-${tab.id}`}
                key={tab.id}
              >
                <div className="row">
                  {productsForTab(tab.id).map((product) => (
                    <div key={product.id} className="col-xl-4 col-lg-6 col-md-6">
                      <BonsaiCard product={product} category={categoryById(product.categoryId)} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
