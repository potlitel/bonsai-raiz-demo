import type { AgeBand, PotType, SpeciesSlug } from '../types';

export interface AttributeOption<T extends string = string> {
  value: T;
  label: string;
}

export const AGE_OPTIONS: ReadonlyArray<AttributeOption<AgeBand | ''>> = [
  { value: '', label: 'Cualquiera' },
  { value: '6-9', label: '6–9 años' },
  { value: '10-14', label: '10–14 años' },
  { value: '15+', label: '15 años o más' },
];

export const POT_OPTIONS: ReadonlyArray<AttributeOption<PotType | ''>> = [
  { value: '', label: 'Cualquiera' },
  { value: 'ceramica', label: 'Cerámica' },
  { value: 'ovalo', label: 'Óvalo' },
  { value: 'rectangular', label: 'Rectangular' },
  { value: 'maceta', label: 'Maceta' },
  { value: 'bandeja', label: 'Bandeja' },
];

export const SPECIES_COLUMNS: ReadonlyArray<ReadonlyArray<AttributeOption<SpeciesSlug>>> = [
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

export const SPECIES_OPTIONS: ReadonlyArray<AttributeOption<SpeciesSlug>> = SPECIES_COLUMNS.flat();

export const AGE_BANDS: readonly AgeBand[] = ['6-9', '10-14', '15+'];

export const POT_TYPES: readonly PotType[] = [
  'ceramica',
  'ovalo',
  'rectangular',
  'maceta',
  'bandeja',
];

export const SPECIES_SLUGS: readonly SpeciesSlug[] = SPECIES_OPTIONS.map((option) => option.value);

const POT_TYPE_BY_TOKEN: Record<string, PotType> = {
  ceramica: 'ceramica',
  ovalo: 'ovalo',
  rectangular: 'rectangular',
  maceta: 'maceta',
  bandeja: 'bandeja',
};

interface SpeciesRule {
  genus: string;
  epithet: string;
  requireToken?: string;
  forbidToken?: string;
}

const SPECIES_RULES: Record<SpeciesSlug, SpeciesRule> = {
  'ficus-retusa': { genus: 'ficus', epithet: 'retusa' },
  'ficus-variegado': { genus: 'ficus', epithet: 'microcarpa', requireToken: 'variegata' },
  'ficus-microcarpa': { genus: 'ficus', epithet: 'microcarpa', forbidToken: 'variegata' },
  carmona: { genus: 'ehretia', epithet: 'microphylla' },
  schefflera: { genus: 'schefflera', epithet: 'arboricola' },
  murraya: { genus: 'murraya', epithet: 'paniculata' },
  crassula: { genus: 'crassula', epithet: 'ovata' },
  olmo: { genus: 'ulmus', epithet: 'parvifolia' },
  arce: { genus: 'acer', epithet: 'palmatum' },
  olivo: { genus: 'olea', epithet: 'europaea' },
  pino: { genus: 'pinus', epithet: 'thunbergii' },
  azalea: { genus: 'rhododendron', epithet: 'indicum' },
  haya: { genus: 'fagus', epithet: 'sylvatica' },
  enebro: { genus: 'juniperus', epithet: 'chinensis' },
  serissa: { genus: 'serissa', epithet: 'foetida' },
  cotoneaster: { genus: 'cotoneaster', epithet: 'horizontalis' },
  glicina: { genus: 'wisteria', epithet: 'sinensis' },
  zelkova: { genus: 'zelkova', epithet: 'serrata' },
  abedul: { genus: 'betula', epithet: 'pendula' },
};

export function normalizeAttributeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function attributeTokens(value: string): string[] {
  const normalized = normalizeAttributeText(value);
  return normalized ? normalized.split(' ') : [];
}

/** Clasifica la maceta por su primera palabra normalizada (sin tildes ni mayúsculas). */
export function potTypeOf(pot: string): PotType | null {
  const [firstToken] = attributeTokens(pot);
  if (!firstToken) return null;
  return POT_TYPE_BY_TOKEN[firstToken] ?? null;
}

/** Coincide por OR entre los slugs seleccionados usando la tabla explícita de binomiales. */
export function matchesSpeciesSlugs(species: string, slugs: readonly SpeciesSlug[]): boolean {
  if (slugs.length === 0) return false;
  const tokens = attributeTokens(species);
  if (tokens.length < 2) return false;
  return slugs.some((slug) => {
    const rule = SPECIES_RULES[slug];
    if (tokens[0] !== rule.genus || tokens[1] !== rule.epithet) return false;
    if (rule.requireToken && !tokens.includes(rule.requireToken)) return false;
    if (rule.forbidToken && tokens.includes(rule.forbidToken)) return false;
    return true;
  });
}
