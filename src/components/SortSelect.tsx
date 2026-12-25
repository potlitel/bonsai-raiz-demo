import { SORT_OPTIONS } from '../lib/catalog';
import type { ProductSort } from '../types';
import { NiceSelect } from './NiceSelect';

interface SortSelectProps {
  value: ProductSort;
  onChange: (sort: ProductSort) => void;
}

export function SortSelect({ value, onChange }: SortSelectProps) {
  return (
    <div className="bonsai-sort-field">
      <span className="bonsai-sort-label" id="catalog-sort-label">
        Ordenar por
      </span>
      <NiceSelect
        id="catalog-sort"
        name="sort"
        value={value}
        options={SORT_OPTIONS}
        onChange={(next) => onChange(next as ProductSort)}
        ariaLabelledBy="catalog-sort-label"
        className="list-sort"
      />
    </div>
  );
}
