import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { formatUsd } from '../../lib/format';
import type { Category } from '../../types';

interface SearchFormProps {
  categories: Category[];
}

type HeroTab = 'comprar' | 'regalar';

const TABS: Array<{ id: HeroTab; label: string }> = [
  { id: 'comprar', label: 'Comprar' },
  { id: 'regalar', label: 'Regalar' },
];

const PRICE_MIN = 100;
const PRICE_MAX = 500;
const PRICE_STEP = 10;

export function SearchForm({ categories }: SearchFormProps) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<HeroTab>('comprar');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [minPrice, setMinPrice] = useState(PRICE_MIN);
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [advancedOpen, setAdvancedOpen] = useState(true);
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    params.set('min', String(minPrice));
    params.set('max', String(maxPrice));
    if (difficulty) params.set('difficulty', difficulty);
    const query = q.trim();
    if (query) params.set('q', query);
    navigate(`/catalogo?${params.toString()}`);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className={`flat-tab flat-tab-form${advancedOpen ? ' bonsai-search-open' : ''}`}>
      <ul className="nav-tab-form style-1 justify-content-center" role="tablist" aria-label="Tipo de búsqueda">
        {TABS.map((item, index) => (
          <li className="nav-tab-item" role="presentation" key={item.id}>
            <a
              href={`#${item.id}`}
              className={`nav-link-item${tab === item.id ? ' active' : ''}`}
              role="tab"
              id={`hero-tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls="hero-search-panel"
              tabIndex={tab === item.id ? 0 : -1}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              onClick={(event) => {
                event.preventDefault();
                setTab(item.id);
              }}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      <div className="tab-content">
        <div
          className="tab-pane fade active show"
          id="hero-search-panel"
          role="tabpanel"
          aria-labelledby={`hero-tab-${tab}`}
        >
          <div className="form-sl">
            <form method="get" onSubmit={handleSubmit} noValidate>
              <div className="wd-find-select">
                <div className="inner-group">
                  <div className="form-group-1 search-form form-style">
                    <label htmlFor="hero-search-q">Buscar</label>
                    <input
                      id="hero-search-q"
                      type="text"
                      className="form-control"
                      name="q"
                      placeholder="Ej. Ficus, arce…"
                      value={q}
                      onChange={(event) => setQ(event.target.value)}
                    />
                  </div>
                  <div className="form-group-2 form-style">
                    <label htmlFor="hero-search-category">Categoría</label>
                    <div className="group-ip">
                      <select
                        id="hero-search-category"
                        name="category"
                        className="bonsai-select"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                      >
                        <option value="">Todas</option>
                        {categories.map((item) => (
                          <option key={item.id} value={item.slug}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group-3 form-style">
                    <label htmlFor="hero-search-difficulty">Dificultad</label>
                    <div className="group-select">
                      <select
                        id="hero-search-difficulty"
                        name="difficulty"
                        className="bonsai-select"
                        value={difficulty}
                        onChange={(event) => setDifficulty(event.target.value)}
                      >
                        <option value="">Cualquiera</option>
                        <option value="principiante">Principiante</option>
                        <option value="intermedio">Intermedio</option>
                        <option value="avanzado">Avanzado</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group-4 box-filter">
                    <button
                      type="button"
                      className={`filter-advanced${advancedOpen ? ' is-active' : ''}`}
                      aria-expanded={advancedOpen}
                      aria-controls="hero-advanced-panel"
                      onClick={() => setAdvancedOpen((open) => !open)}
                    >
                      <span className="icon icon-faders" aria-hidden="true" />
                      <span className="text-1">Filtros</span>
                    </button>
                  </div>
                </div>
                <button type="submit" className="tf-btn primary">
                  Buscar
                </button>
              </div>

              <div
                id="hero-advanced-panel"
                className={`wd-search-form bonsai-advanced-panel${advancedOpen ? ' is-open' : ''}`}
              >
                <div className="grid-2 group-box group-price bonsai-price-single">
                  <div className="widget-price">
                    <div className="box-title-price">
                      <span className="title-price">Rango de precio</span>
                      <div className="caption-price">
                        <span className="bonsai-price-from">desde</span>
                        <span className="fw-7 bonsai-price-value">{formatUsd(minPrice * 100)}</span>
                        <span className="bonsai-price-from">hasta</span>
                        <span className="fw-7 bonsai-price-value">{formatUsd(maxPrice * 100)}</span>
                      </div>
                    </div>
                    <div className="bonsai-range">
                      <input
                        type="range"
                        min={PRICE_MIN}
                        max={PRICE_MAX}
                        step={PRICE_STEP}
                        value={minPrice}
                        aria-label="Precio mínimo en USD"
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setMinPrice(Math.min(value, maxPrice));
                        }}
                      />
                      <input
                        type="range"
                        min={PRICE_MIN}
                        max={PRICE_MAX}
                        step={PRICE_STEP}
                        value={maxPrice}
                        aria-label="Precio máximo en USD"
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setMaxPrice(Math.max(value, minPrice));
                        }}
                      />
                    </div>
                    <div className="bonsai-range-limits" aria-hidden="true">
                      <span>{formatUsd(PRICE_MIN * 100)}</span>
                      <span>{formatUsd(PRICE_MAX * 100)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
