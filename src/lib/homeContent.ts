import type {
  BenefitItem,
  ContactInfo,
  CounterItem,
  HeroSlide,
  HomeContent,
  PartnerItem,
  ServiceItem,
  TeamMember,
} from '../types';
import { requestToPromise, runTx } from '../db/database';
import { isAllowedImageRef, validateImageRef } from './media';

export const HOME_SECTION_KEYS = [
  'hero',
  'services',
  'counters',
  'benefits',
  'team',
  'partners',
  'contact',
] as const;

export type HomeSectionKey = (typeof HOME_SECTION_KEYS)[number];

export const HOME_SECTION_LABELS: Record<HomeSectionKey, string> = {
  hero: 'Hero',
  services: 'Servicios',
  counters: 'Contadores',
  benefits: 'Beneficios',
  team: 'Equipo',
  partners: 'Socios',
  contact: 'Contacto',
};

/** Iconos conocidos del set del template Homzen (font-icons.css). */
export const HOME_ICONS: string[] = [
  'icon-360',
  'icon-airplane-landing',
  'icon-apartment',
  'icon-arr-down',
  'icon-arr-l',
  'icon-arrow-down-right',
  'icon-arrow-down-right2',
  'icon-arrow-left2',
  'icon-arrow-right2',
  'icon-arr-r',
  'icon-bathtub',
  'icon-bed',
  'icon-bed-line',
  'icon-booking',
  'icon-bookmark',
  'icon-broom',
  'icon-buy-home',
  'icon-calendar',
  'icon-carbon',
  'icon-categories',
  'icon-categories2',
  'icon-categories-3',
  'icon-clock-countdown',
  'icon-close2',
  'icon-coffee',
  'icon-commercial',
  'icon-commercial2',
  'icon-crop',
  'icon-dashboard',
  'icon-dishwasher',
  'icon-double-ruler',
  'icon-download',
  'icon-dresser',
  'icon-edit',
  'icon-eye',
  'icon-eye-off',
  'icon-facebook',
  'icon-faders',
  'icon-farm',
  'icon-file-text',
  'icon-garage',
  'icon-guarantee',
  'icon-hair-dryer',
  'icon-hammer',
  'icon-hand',
  'icon-hanger',
  'icon-heart',
  'icon-home',
  'icon-home-location',
  'icon-hospital',
  'icon-house-line',
  'icon-images',
  'icon-img-2',
  'icon-iron',
  'icon-island',
  'icon-kit',
  'icon-lighthouse',
  'icon-linkedin',
  'icon-list-dashes',
  'icon-location',
  'icon-lockbox',
  'icon-lockers',
  'icon-mail',
  'icon-map-trifold',
  'icon-messages',
  'icon-microwave',
  'icon-minus',
  'icon-office',
  'icon-package',
  'icon-phone',
  'icon-phone2',
  'icon-pillows',
  'icon-pinterest',
  'icon-pinterest2',
  'icon-play',
  'icon-play2',
  'icon-profile',
  'icon-proven',
  'icon-refrigerator',
  'icon-rent-home',
  'icon-review',
  'icon-ruler',
  'icon-sale-home',
  'icon-search',
  'icon-secure',
  'icon-security',
  'icon-send',
  'icon-share',
  'icon-shower',
  'icon-sign-out',
  'icon-sliders-horizontal',
  'icon-smoke-alarm',
  'icon-sold',
  'icon-star',
  'icon-studio',
  'icon-support',
  'icon-tick',
  'icon-toilet',
  'icon-townhouse',
  'icon-trash',
  'icon-tv',
  'icon-twitter',
  'icon-villa',
  'icon-villa5',
  'icon-ware',
  'icon-warehouse',
  'icon-windmill',
  'icon-youtube',
];

export type HomeValidationErrors = Record<string, string>;

export class HomeContentError extends Error {
  readonly errors: HomeValidationErrors;

  constructor(message: string, errors: HomeValidationErrors = {}) {
    super(message);
    this.name = 'HomeContentError';
    this.errors = errors;
    Object.setPrototypeOf(this, HomeContentError.prototype);
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function objectId(value: Record<string, unknown>): string | null {
  return isNonEmptyString(value.id) ? value.id.trim() : null;
}

function validateCollection(
  key: HomeSectionKey,
  value: unknown,
  itemValidator: (
    item: Record<string, unknown>,
    index: number,
  ) => HomeValidationErrors,
): HomeValidationErrors {
  const errors: HomeValidationErrors = {};
  if (!Array.isArray(value)) {
    errors[key] = 'La sección debe ser una lista de elementos.';
    return errors;
  }
  if (value.length === 0) {
    errors[key] = 'La sección necesita al menos un elemento.';
    return errors;
  }
  const seenIds = new Set<string>();
  value.forEach((rawItem, index) => {
    const path = `${key}.${index}`;
    if (!isObject(rawItem)) {
      errors[path] = 'El elemento no es válido.';
      return;
    }
    const id = objectId(rawItem);
    if (!id) {
      errors[`${path}.id`] = 'Cada elemento necesita un identificador.';
    } else if (seenIds.has(id)) {
      errors[`${path}.id`] = 'Los identificadores deben ser únicos.';
    } else {
      seenIds.add(id);
    }
    Object.assign(errors, itemValidator(rawItem, index));
  });
  return errors;
}

function requiredText(
  item: Record<string, unknown>,
  field: string,
  path: string,
  message: string,
  errors: HomeValidationErrors,
): void {
  if (!isNonEmptyString(item[field])) errors[`${path}.${field}`] = message;
}

function requireImage(
  item: Record<string, unknown>,
  field: string,
  path: string,
  message: string,
  errors: HomeValidationErrors,
): void {
  const value = item[field];
  if (typeof value !== 'string' || !value.trim()) {
    errors[`${path}.${field}`] = message;
    return;
  }
  const imageError = validateImageRef(value);
  if (imageError) errors[`${path}.${field}`] = imageError;
}

function requireIcon(
  item: Record<string, unknown>,
  field: string,
  path: string,
  errors: HomeValidationErrors,
): void {
  const value = item[field];
  if (!isNonEmptyString(value)) {
    errors[`${path}.${field}`] = 'Elige un icono.';
  } else if (!HOME_ICONS.includes(value)) {
    errors[`${path}.${field}`] =
      'Elige un icono conocido del template (por ejemplo, icon-hand).';
  }
}

function validateHero(value: unknown): HomeValidationErrors {
  return validateCollection('hero', value, (item, index) => {
    const path = `hero.${index}`;
    const errors: HomeValidationErrors = {};
    requireImage(
      item,
      'image',
      path,
      `Indica la imagen de la diapositiva ${index + 1}.`,
      errors,
    );
    requiredText(item, 'title', path, 'Escribe el título de la diapositiva.', errors);
    requiredText(item, 'highlight', path, 'Escribe la palabra destacada.', errors);
    requiredText(item, 'subtitle', path, 'Escribe el subtítulo de la diapositiva.', errors);
    requiredText(item, 'alt', path, 'Escribe el texto alternativo de la imagen.', errors);
    return errors;
  });
}

function validateServices(value: unknown): HomeValidationErrors {
  return validateCollection('services', value, (item, index) => {
    const path = `services.${index}`;
    const errors: HomeValidationErrors = {};
    requireIcon(item, 'icon', path, errors);
    requiredText(item, 'title', path, 'Escribe el título del servicio.', errors);
    requiredText(item, 'description', path, 'Escribe la descripción del servicio.', errors);
    return errors;
  });
}

function validateCounters(value: unknown): HomeValidationErrors {
  return validateCollection('counters', value, (item, index) => {
    const path = `counters.${index}`;
    const errors: HomeValidationErrors = {};
    const amount = item.value;
    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 0) {
      errors[`${path}.value`] = 'Escribe un número entero mayor o igual a 0.';
    }
    requiredText(item, 'label', path, 'Escribe la etiqueta del contador.', errors);
    return errors;
  });
}

function validateBenefits(value: unknown): HomeValidationErrors {
  return validateCollection('benefits', value, (item, index) => {
    const path = `benefits.${index}`;
    const errors: HomeValidationErrors = {};
    requireIcon(item, 'icon', path, errors);
    requiredText(item, 'title', path, 'Escribe el título del beneficio.', errors);
    requiredText(item, 'description', path, 'Escribe la descripción del beneficio.', errors);
    return errors;
  });
}

function validateTeam(value: unknown): HomeValidationErrors {
  return validateCollection('team', value, (item, index) => {
    const path = `team.${index}`;
    const errors: HomeValidationErrors = {};
    requiredText(item, 'name', path, 'Escribe el nombre del miembro.', errors);
    requiredText(item, 'role', path, 'Escribe el rol del miembro.', errors);
    requireImage(
      item,
      'image',
      path,
      `Indica la imagen del miembro ${index + 1}.`,
      errors,
    );
    requiredText(item, 'alt', path, 'Escribe el texto alternativo de la foto.', errors);
    return errors;
  });
}

function validatePartners(value: unknown): HomeValidationErrors {
  return validateCollection('partners', value, (item, index) => {
    const path = `partners.${index}`;
    const errors: HomeValidationErrors = {};
    requiredText(item, 'name', path, 'Escribe el nombre del socio.', errors);
    return errors;
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContact(value: unknown): HomeValidationErrors {
  const errors: HomeValidationErrors = {};
  if (!isObject(value)) {
    errors.contact = 'La sección de contacto no es válida.';
    return errors;
  }
  requiredText(value, 'description', 'contact', 'Escribe la descripción del contacto.', errors);
  requiredText(value, 'address', 'contact', 'Escribe la dirección.', errors);
  requiredText(value, 'phone', 'contact', 'Escribe el teléfono.', errors);
  const email = value.email;
  if (!isNonEmptyString(email)) {
    errors['contact.email'] = 'Escribe el email de contacto.';
  } else if (!EMAIL_RE.test(email.trim())) {
    errors['contact.email'] = 'Escribe un email de contacto válido.';
  }
  return errors;
}

export function validateHomeSection(
  key: HomeSectionKey,
  value: unknown,
): HomeValidationErrors {
  switch (key) {
    case 'hero':
      return validateHero(value);
    case 'services':
      return validateServices(value);
    case 'counters':
      return validateCounters(value);
    case 'benefits':
      return validateBenefits(value);
    case 'team':
      return validateTeam(value);
    case 'partners':
      return validatePartners(value);
    case 'contact':
      return validateContact(value);
    default:
      return { [String(key)]: 'Sección de contenido desconocida.' };
  }
}

export function validateHomeContent(value: unknown): HomeValidationErrors {
  if (!isObject(value)) {
    return { content: 'El contenido de la Home no es un objeto válido.' };
  }
  const errors: HomeValidationErrors = {};
  for (const key of HOME_SECTION_KEYS) {
    const sectionErrors = validateHomeSection(key, value[key]);
    for (const [path, message] of Object.entries(sectionErrors)) {
      errors[`content.${path}`] = message;
    }
  }
  return errors;
}

export function firstValidationMessage(errors: HomeValidationErrors): string {
  const first = Object.values(errors)[0];
  return first ?? 'Revisa los campos marcados.';
}

function assertValidSection(key: HomeSectionKey, value: unknown): void {
  const errors = validateHomeSection(key, value);
  if (Object.keys(errors).length > 0) {
    throw new HomeContentError(firstValidationMessage(errors), errors);
  }
}

/**
 * Reemplaza solo una sección de `meta.content` de forma atómica, previa
 * validación. Si la validación o la lectura fallan, `meta.content` queda igual.
 */
export async function saveHomeSection(
  db: IDBDatabase,
  key: HomeSectionKey,
  value: unknown,
): Promise<HomeContent> {
  assertValidSection(key, value);
  return runTx<HomeContent>(db, 'meta', 'readwrite', async (tx) => {
    const meta = tx.objectStore('meta');
    const record = (await requestToPromise(meta.get('content'))) as
      | { key: string; value: unknown }
      | undefined;
    if (!record || !isObject(record.value)) {
      throw new HomeContentError('El contenido de la Home aún no está disponible.');
    }
    assertValidSection(key, value);
    const next: HomeContent = {
      ...(record.value as unknown as HomeContent),
      [key]: value,
    };
    await requestToPromise(meta.put({ key: 'content', value: next }));
    return next;
  });
}

/* Referencias de tipo para documentar los validadores por sección. */
export type HomeSectionValueMap = {
  hero: HeroSlide[];
  services: ServiceItem[];
  counters: CounterItem[];
  benefits: BenefitItem[];
  team: TeamMember[];
  partners: PartnerItem[];
  contact: ContactInfo;
};

export { isAllowedImageRef };
