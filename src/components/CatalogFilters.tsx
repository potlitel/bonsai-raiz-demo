import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  DIFFICULTY_OPTIONS,
  hasAdvancedCatalogFilters,
  type CatalogFilterPatch,
  type CatalogQueryState,
} from '../lib/catalog';
import { formatUsd } from '../lib/format';
import { AGE_OPTIONS, POT_OPTIONS, SPECIES_COLUMNS } from '../lib/productAttributes';
import type { AgeBand, Category, Difficulty, PotType, SpeciesSlug } from '../types';
import { NiceSelect, type NiceSelectOption } from './NiceSelect';

interface CatalogFiltersProps {
  categories: Category[];
  query: CatalogQueryState;
  priceBounds: { min: number; max: number };
  heightBounds: { min: number; max: number };
  hasActiveFilters: boolean;
  onChange: (patch: CatalogFilterPatch) => void;
  onSearchSubmit: (q: string) => void;
  onClear: () => void;
}

function rangeTrackBackground(fromPct: number, toPct: number): string {
  return `linear-gradient(to right, #e4e4e4 0%, #e4e4e4 ${fromPct}%, #161e2d ${fromPct}%, #161e2d ${toPct}%, #e4e4e4 ${toPct}%, #e4e4e4 100%)`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function CatalogFilters({
  categories,
  query,
  priceBounds,
  heightBounds,
  hasActiveFilters,
  onChange,
  onSearchSubmit,
  onClear,
}: CatalogFiltersProps) {
  const [search, setSearch] = useState(query.q);
  const [advancedOpen, setAdvancedOpen] = useState(() => hasAdvancedCatalogFilters(query));
  const panelRef = useRef<HTMLDivElement | null>(null);
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setSearch(query.q);
  }, [query.q]);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === query.q) return undefined;
    const timer = window.setTimeout(() => {
      onChange({ q: trimmed });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, query.q, onChange]);

  useEffect(() => {
    if (!advancedOpen) return undefined;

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

  const knownCategory = useMemo(
    () => categories.some((category) => category.slug === query.category),
    [categories, query.category],
  );

  const categoryOptions = useMemo<NiceSelectOption[]>(() => {
    const options: NiceSelectOption[] = [
      { value: '', label: 'Todas las categorías' },
      ...categories.map((category) => ({ value: category.slug, label: category.name })),
    ];
    if (query.category && !knownCategory) {
      options.push({ value: query.category, label: query.category });
    }
    return options;
  }, [categories, query.category, knownCategory]);

  const span = Math.max(1, priceBounds.max - priceBounds.min);
  const minValue =
    query.minUsd !== null ? clamp(query.minUsd, priceBounds.min, priceBounds.max) : priceBounds.min;
  const maxValue =
    query.maxUsd !== null ? clamp(query.maxUsd, priceBounds.min, priceBounds.max) : priceBounds.max;
  const orderedMin = Math.min(minValue, maxValue);
  const orderedMax = Math.max(minValue, maxValue);
  const fromPct = ((orderedMin - priceBounds.min) / span) * 100;
  const toPct = ((orderedMax - priceBounds.min) / span) * 100;
  const overlapOnRight =
    orderedMin === orderedMax && orderedMin > (priceBounds.min + priceBounds.max) / 2;

  const heightSpan = Math.max(1, heightBounds.max - heightBounds.min);
  const heightMinValue =
    query.heightMinCm !== null
      ? clamp(query.heightMinCm, heightBounds.min, heightBounds.max)
      : heightBounds.min;
  const heightMaxValue =
    query.heightMaxCm !== null
      ? clamp(query.heightMaxCm, heightBounds.min, heightBounds.max)
      : heightBounds.max;
  const orderedHeightMin = Math.min(heightMinValue, heightMaxValue);
  const orderedHeightMax = Math.max(heightMinValue, heightMaxValue);
  const heightFromPct = ((orderedHeightMin - heightBounds.min) / heightSpan) * 100;
  const heightToPct = ((orderedHeightMax - heightBounds.min) / heightSpan) * 100;
  const heightOverlapOnRight =
    orderedHeightMin === orderedHeightMax &&
    orderedHeightMin > (heightBounds.min + heightBounds.max) / 2;

  const toggleSpecies = (slug: SpeciesSlug) => {
    const selected = query.species.includes(slug)
      ? query.species.filter((item) => item !== slug)
      : [...query.species, slug];
    onChange({ species: selected });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchSubmit(search.trim());
  };

  const handleClear = () => {
    setSearch('');
    setAdvancedOpen(false);
    onClear();
  };

  return (
    <div className="flat-tab flat-tab-form bonsai-catalog-filters">
      <form method="get" className="form-sl" onSubmit={handleSubmit} noValidate>
        <div className="wd-find-select shadow-st">
          <div className="inner-group">
            <div className="form-group-1 search-form form-style">
              <label htmlFor="catalog-search">Buscar</label>
              <input
                id="catalog-search"
                name="q"
                type="text"
                className="form-control"
                placeholder="Ej. Ficus, arce…"
                value={search}
                autoComplete="off"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="form-group-2 form-style">
              <label htmlFor="catalog-category">Categoría</label>
              <div className="group-select">
                <NiceSelect
                  id="catalog-category"
                  name="category"
                  value={query.category}
                  options={categoryOptions}
                  onChange={(value) => onChange({ category: value })}
                  ariaLabel="Categoría"
                />
              </div>
            </div>
            <div className="form-group-3 form-style">
              <label htmlFor="catalog-difficulty">Dificultad</label>
              <div className="group-select">
                <NiceSelect
                  id="catalog-difficulty"
                  name="difficulty"
                  value={query.difficulty}
                  options={DIFFICULTY_OPTIONS}
                  onChange={(value) => onChange({ difficulty: value as Difficulty | '' })}
                  ariaLabel="Dificultad"
                />
              </div>
            </div>
            <div className="form-group-4 box-filter">
              <button
                ref={filterButtonRef}
                type="button"
                className="filter-advanced pull-right"
                aria-expanded={advancedOpen}
                aria-controls="catalog-advanced-panel"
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
          id="catalog-advanced-panel"
          ref={panelRef}
          className={`wd-search-form${advancedOpen ? ' show' : ''}`}
        >
          <div className="grid-2 group-box group-price">
            <div className="widget-price">
              <div className="box-title-price">
                <span className="title-price">Rango de precio</span>
                <div className="caption-price">
                  <span>desde</span>{' '}
                  <span className="fw-7">{formatUsd(orderedMin * 100)}</span>{' '}
                  <span>hasta</span>{' '}
                  <span className="fw-7">{formatUsd(orderedMax * 100)}</span>
                </div>
              </div>
              <div className="bonsai-range">
                <div
                  className="bonsai-range-track"
                  aria-hidden="true"
                  style={{ background: rangeTrackBackground(fromPct, toPct) }}
                />
                <input
                  type="range"
                  min={priceBounds.min}
                  max={priceBounds.max}
                  step={1}
                  value={orderedMin}
                  aria-label={`Precio mínimo en USD: ${formatUsd(orderedMin * 100)}`}
                  style={{ zIndex: overlapOnRight ? 3 : 2 }}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    const next = Math.min(value, orderedMax);
                    onChange({ min: next <= priceBounds.min ? null : next });
                  }}
                />
                <input
                  type="range"
                  min={priceBounds.min}
                  max={priceBounds.max}
                  step={1}
                  value={orderedMax}
                  aria-label={`Precio máximo en USD: ${formatUsd(orderedMax * 100)}`}
                  style={{ zIndex: overlapOnRight ? 2 : 3 }}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    const next = Math.max(value, orderedMin);
                    onChange({ max: next >= priceBounds.max ? null : next });
                  }}
                />
              </div>
            </div>

            <div className="widget-price">
              <div className="box-title-price">
                <span className="title-price">Rango de altura</span>
                <div className="caption-price">
                  <span>desde</span>{' '}
                  <span className="fw-7">{orderedHeightMin} cm</span>{' '}
                  <span>hasta</span>{' '}
                  <span className="fw-7">{orderedHeightMax} cm</span>
                </div>
              </div>
              <div className="bonsai-range">
                <div
                  className="bonsai-range-track"
                  aria-hidden="true"
                  style={{
                    background: rangeTrackBackground(heightFromPct, heightToPct),
                  }}
                />
                <input
                  type="range"
                  min={heightBounds.min}
                  max={heightBounds.max}
                  step={1}
                  value={orderedHeightMin}
                  aria-label={`Altura mínima en cm: ${orderedHeightMin} cm`}
                  style={{ zIndex: heightOverlapOnRight ? 3 : 2 }}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    const next = Math.min(value, orderedHeightMax);
                    onChange({
                      heightMinCm: next <= heightBounds.min ? null : next,
                    });
                  }}
                />
                <input
                  type="range"
                  min={heightBounds.min}
                  max={heightBounds.max}
                  step={1}
                  value={orderedHeightMax}
                  aria-label={`Altura máxima en cm: ${orderedHeightMax} cm`}
                  style={{ zIndex: heightOverlapOnRight ? 2 : 3 }}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    const next = Math.max(value, orderedHeightMin);
                    onChange({
                      heightMaxCm: next >= heightBounds.max ? null : next,
                    });
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid-2 group-box">
            <div className="group-select grid-2">
              <div className="box-select">
                <label className="title-select text-variant-1" htmlFor="catalog-advanced-age">
                  Edad
                </label>
                <div className="bonsai-select-wrap">
                  <select
                    id="catalog-advanced-age"
                    name="age"
                    className="bonsai-select"
                    value={query.age}
                    onChange={(event) =>
                      onChange({ age: event.target.value as AgeBand | '' })
                    }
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
                <label className="title-select text-variant-1" htmlFor="catalog-advanced-pot">
                  Maceta
                </label>
                <div className="bonsai-select-wrap">
                  <select
                    id="catalog-advanced-pot"
                    name="pot"
                    className="bonsai-select"
                    value={query.pot}
                    onChange={(event) =>
                      onChange({ pot: event.target.value as PotType | '' })
                    }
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

            <div className="group-select">
              <div className="box-select">
                <span className="title-select text-variant-1">Disponibilidad</span>
                <div className="group-checkbox">
                  <div className="amenities-item">
                    <input
                      id="catalog-stock"
                      name="stock"
                      type="checkbox"
                      className="tf-checkbox style-1"
                      checked={query.inStockOnly}
                      onChange={(event) => onChange({ inStockOnly: event.target.checked })}
                    />
                    <label htmlFor="catalog-stock" className="text-cb-amenities">
                      Solo disponibles
                    </label>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="tf-btn bonsai-clear-filters mt-16"
                disabled={!hasActiveFilters}
                onClick={handleClear}
              >
                Limpiar filtros
              </button>
            </div>
          </div>

          <div className="group-checkbox">
            <div className="text-1">Especies:</div>
            <div className="group-amenities mt-8 grid-6">
              {SPECIES_COLUMNS.map((column) => (
                <div className="box-amenities" key={column[0].value}>
                  {column.map((option, index) => {
                    const inputId = `catalog-species-${option.value}`;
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
                          checked={query.species.includes(option.value)}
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
  );
}
