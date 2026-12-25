import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { formatUsd } from '../../lib/format';
import type { Category } from '../../types';

interface SearchFormProps {
  categories: Category[];
}

type HeroTab = 'comprar' | 'regalar';

interface FilterOption {
  value: string;
  label: string;
}

const TABS: Array<{ id: HeroTab; label: string }> = [
  { id: 'comprar', label: 'Comprar' },
  { id: 'regalar', label: 'Regalar' },
];

const PRICE_MIN = 100;
const PRICE_MAX = 500;
const PRICE_STEP = 10;

const HEIGHT_MIN = 20;
const HEIGHT_MAX = 60;
const HEIGHT_STEP = 1;

const AGE_OPTIONS: FilterOption[] = [
  { value: '', label: 'Cualquiera' },
  { value: '6-9', label: '6–9 años' },
  { value: '10-14', label: '10–14 años' },
  { value: '15+', label: '15 años o más' },
];

const POT_OPTIONS: FilterOption[] = [
  { value: '', label: 'Cualquiera' },
  { value: 'ceramica', label: 'Cerámica' },
  { value: 'ovalo', label: 'Óvalo' },
  { value: 'rectangular', label: 'Rectangular' },
  { value: 'maceta', label: 'Maceta' },
  { value: 'bandeja', label: 'Bandeja' },
];

const SPECIES_COLUMNS: FilterOption[][] = [
  [
    { value: 'ficus-retusa', label: 'Ficus retusa' },
    { value: 'ficus-variegado', label: 'Ficus variegado' },
    { value: 'ficus-microcarpa', label: 'Ficus microcarpa' },
    { value: 'carmona', label: 'Carmona' },
  ],
  [
    { value: 'schefflera', label: 'Schefflera' },
    { value: 'murraya', label: 'Murraya' },
    { value: 'crassula', label: 'Crassula' },
  ],
  [
    { value: 'olmo', label: 'Olmo chino' },
    { value: 'arce', label: 'Arce japonés' },
    { value: 'olivo', label: 'Olivo' },
  ],
  [
    { value: 'pino', label: 'Pino negro' },
    { value: 'azalea', label: 'Azalea' },
    { value: 'haya', label: 'Haya' },
  ],
  [
    { value: 'enebro', label: 'Enebro' },
    { value: 'serissa', label: 'Serissa' },
    { value: 'cotoneaster', label: 'Cotoneaster' },
  ],
  [
    { value: 'glicina', label: 'Glicina' },
    { value: 'zelkova', label: 'Zelkova' },
    { value: 'abedul', label: 'Abedul' },
  ],
];

function rangeTrackBackground(fromPct: number, toPct: number): string {
  return `linear-gradient(to right, #e4e4e4 0%, #e4e4e4 ${fromPct}%, #161e2d ${fromPct}%, #161e2d ${toPct}%, #e4e4e4 ${toPct}%, #e4e4e4 100%)`;
}

export function SearchForm({ categories }: SearchFormProps) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<HeroTab>('comprar');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [age, setAge] = useState('');
  const [pot, setPot] = useState('');
  const [species, setSpecies] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState(PRICE_MIN);
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [heightMin, setHeightMin] = useState(HEIGHT_MIN);
  const [heightMax, setHeightMax] = useState(HEIGHT_MAX);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!advancedOpen) return;

    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (filterButtonRef.current?.contains(target)) return;
      setAdvancedOpen(false);
    };

    const onDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setAdvancedOpen(false);
      filterButtonRef.current?.focus();
    };

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onDocumentKeyDown);
    };
  }, [advancedOpen]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    params.set('min', String(minPrice));
    params.set('max', String(maxPrice));
    if (heightMin !== HEIGHT_MIN || heightMax !== HEIGHT_MAX) {
      params.set('heightMin', String(heightMin));
      params.set('heightMax', String(heightMax));
    }
    if (difficulty) params.set('difficulty', difficulty);
    if (age) params.set('age', age);
    if (pot) params.set('pot', pot);
    if (species.length > 0) params.set('species', species.join(','));
    const query = q.trim();
    if (query) params.set('q', query);
    navigate(`/catalogo?${params.toString()}`);
  };

  const toggleSpecies = (value: string) => {
    setSpecies((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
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

  const priceFromPct = ((minPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const priceToPct = ((maxPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const heightFromPct = ((heightMin - HEIGHT_MIN) / (HEIGHT_MAX - HEIGHT_MIN)) * 100;
  const heightToPct = ((heightMax - HEIGHT_MIN) / (HEIGHT_MAX - HEIGHT_MIN)) * 100;
  const priceOverlapOnRight = minPrice === maxPrice && minPrice > (PRICE_MIN + PRICE_MAX) / 2;
  const heightOverlapOnRight = heightMin === heightMax && heightMin > (HEIGHT_MIN + HEIGHT_MAX) / 2;

  return (
    <div className="flat-tab flat-tab-form">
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
                      ref={filterButtonRef}
                      type="button"
                      className="filter-advanced pull-right"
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
                ref={panelRef}
                className={`wd-search-form${advancedOpen ? ' show' : ''}`}
              >
                <div className="grid-2 group-box group-price">
                  <div className="widget-price">
                    <div className="box-title-price">
                      <span className="title-price">Rango de precio</span>
                      <div className="caption-price">
                        <span>desde</span>{' '}
                        <span id="slider-range-value1" className="fw-7">
                          {formatUsd(minPrice * 100)}
                        </span>{' '}
                        <span>hasta</span>{' '}
                        <span id="slider-range-value2" className="fw-7">
                          {formatUsd(maxPrice * 100)}
                        </span>
                      </div>
                    </div>
                    <div id="slider-range" className="bonsai-range">
                      <div
                        className="bonsai-range-track"
                        aria-hidden="true"
                        style={{ background: rangeTrackBackground(priceFromPct, priceToPct) }}
                      />
                      <input
                        type="range"
                        min={PRICE_MIN}
                        max={PRICE_MAX}
                        step={PRICE_STEP}
                        value={minPrice}
                        aria-label="Precio mínimo en USD"
                        style={{ zIndex: priceOverlapOnRight ? 3 : 2 }}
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
                        style={{ zIndex: priceOverlapOnRight ? 2 : 3 }}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setMaxPrice(Math.max(value, minPrice));
                        }}
                      />
                    </div>
                    <div className="slider-labels">
                      <div>
                        <input type="hidden" name="min-value" value={minPrice} />
                        <input type="hidden" name="max-value" value={maxPrice} />
                      </div>
                    </div>
                  </div>

                  <div className="widget-price">
                    <div className="box-title-price">
                      <span className="title-price">Rango de altura</span>
                      <div className="caption-price">
                        <span>desde</span>{' '}
                        <span id="slider-range-value01" className="fw-7">
                          {heightMin} cm
                        </span>{' '}
                        <span>hasta</span>{' '}
                        <span id="slider-range-value02" className="fw-7">
                          {heightMax} cm
                        </span>
                      </div>
                    </div>
                    <div id="slider-range2" className="bonsai-range">
                      <div
                        className="bonsai-range-track"
                        aria-hidden="true"
                        style={{ background: rangeTrackBackground(heightFromPct, heightToPct) }}
                      />
                      <input
                        type="range"
                        min={HEIGHT_MIN}
                        max={HEIGHT_MAX}
                        step={HEIGHT_STEP}
                        value={heightMin}
                        aria-label="Altura mínima en cm"
                        style={{ zIndex: heightOverlapOnRight ? 3 : 2 }}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setHeightMin(Math.min(value, heightMax));
                        }}
                      />
                      <input
                        type="range"
                        min={HEIGHT_MIN}
                        max={HEIGHT_MAX}
                        step={HEIGHT_STEP}
                        value={heightMax}
                        aria-label="Altura máxima en cm"
                        style={{ zIndex: heightOverlapOnRight ? 2 : 3 }}
                        onChange={(event) => {
                          const value = Number(event.target.value);
                          setHeightMax(Math.max(value, heightMin));
                        }}
                      />
                    </div>
                    <div className="slider-labels">
                      <div>
                        <input type="hidden" name="min-value2" value={heightMin} />
                        <input type="hidden" name="max-value2" value={heightMax} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid-2 group-box">
                  <div className="group-select grid-2">
                    <div className="box-select">
                      <label className="title-select text-variant-1" htmlFor="hero-advanced-category">
                        Categoría
                      </label>
                      <div className="bonsai-select-wrap">
                        <select
                          id="hero-advanced-category"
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
                    <div className="box-select">
                      <label className="title-select text-variant-1" htmlFor="hero-advanced-difficulty">
                        Dificultad
                      </label>
                      <div className="bonsai-select-wrap">
                        <select
                          id="hero-advanced-difficulty"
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
                  </div>
                  <div className="group-select grid-2">
                    <div className="box-select">
                      <label className="title-select text-variant-1" htmlFor="hero-advanced-age">
                        Edad
                      </label>
                      <div className="bonsai-select-wrap">
                        <select
                          id="hero-advanced-age"
                          name="age"
                          className="bonsai-select"
                          value={age}
                          onChange={(event) => setAge(event.target.value)}
                        >
                          {AGE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="box-select">
                      <label className="title-select fw-5" htmlFor="hero-advanced-pot">
                        Maceta
                      </label>
                      <div className="bonsai-select-wrap">
                        <select
                          id="hero-advanced-pot"
                          name="pot"
                          className="bonsai-select"
                          value={pot}
                          onChange={(event) => setPot(event.target.value)}
                        >
                          {POT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="group-checkbox">
                  <div className="text-1">Especies:</div>
                  <div className="group-amenities mt-8 grid-6">
                    {SPECIES_COLUMNS.map((column) => (
                      <div className="box-amenities" key={column[0].value}>
                        {column.map((option, index) => {
                          const inputId = `species-${option.value}`;
                          return (
                            <fieldset
                              className={`amenities-item${index > 0 ? ' mt-12' : ''}`}
                              key={option.value}
                            >
                              <input
                                type="checkbox"
                                className="tf-checkbox style-1"
                                id={inputId}
                                value={option.value}
                                checked={species.includes(option.value)}
                                onChange={() => toggleSpecies(option.value)}
                              />
                              <label htmlFor={inputId} className="text-cb-amenities">
                                {option.label}
                              </label>
                            </fieldset>
                          );
                        })}
                      </div>
                    ))}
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
