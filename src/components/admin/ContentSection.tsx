import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { newId } from '../../lib/editorial';
import {
  HOME_ICONS,
  HOME_SECTION_KEYS,
  HOME_SECTION_LABELS,
  HomeContentError,
  firstValidationMessage,
  saveHomeSection,
  validateHomeSection,
  type HomeSectionKey,
  type HomeValidationErrors,
} from '../../lib/homeContent';
import { commerceErrorMessage } from '../../state/commerceError';
import { useStore } from '../../state/StoreContext';
import { useToast } from '../../state/ToastContext';
import type {
  BenefitItem,
  ContactInfo,
  CounterItem,
  HeroSlide,
  HomeContent,
  PartnerItem,
  ServiceItem,
  TeamMember,
} from '../../types';
import { Modal } from '../Modal';
import { ContentPreview } from './ContentPreview';
import { MediaPicker } from './MediaPicker';

interface ContentSectionProps {
  content: HomeContent;
  onRefresh: () => Promise<void>;
}

const SECTION_DESCRIPTIONS: Record<HomeSectionKey, string> = {
  hero:
    'Diapositivas del hero: imagen de fondo, título, palabra destacada, subtítulo y texto alternativo.',
  services:
    'Tarjetas de servicios de la Home. Los contadores se editan en su propia subsección.',
  counters:
    'Cifras destacadas que acompañan a la sección de servicios en la Home.',
  benefits:
    'Ventajas de la tienda con icono, título y descripción en la sección de beneficios.',
  team:
    'Miembros del equipo con foto, rol y texto alternativo en la sección Nosotros.',
  partners:
    'Socios del carrusel de la Home. El orden de la lista se refleja al guardar.',
  contact:
    'Datos publicados en el Footer y en la tarjeta de asesoría de /cuenta.',
};

function cloneHomeContent(content: HomeContent): HomeContent {
  return {
    hero: content.hero.map((item) => ({ ...item })),
    services: content.services.map((item) => ({ ...item })),
    counters: content.counters.map((item) => ({ ...item })),
    benefits: content.benefits.map((item) => ({ ...item })),
    team: content.team.map((item) => ({ ...item })),
    partners: content.partners.map((item) => ({ ...item })),
    contact: { ...content.contact },
  };
}

function uniqueItemId(prefix: string, items: Array<{ id: string }>): string {
  const used = new Set(items.map((item) => item.id));
  let id = newId(prefix);
  while (used.has(id)) id = newId(prefix);
  return id;
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

interface ContentTextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
  multiline?: boolean;
  type?: 'text' | 'email' | 'tel' | 'url';
  inputMode?: 'text' | 'email' | 'tel' | 'numeric' | 'decimal';
}

function ContentTextField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  multiline = false,
  type = 'text',
  inputMode,
}: ContentTextFieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="bonsai-greenhouse-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          className="bonsai-greenhouse-textarea"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={3}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
      ) : (
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          className="bonsai-greenhouse-input"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          autoComplete="off"
        />
      )}
      {error ? (
        <p id={`${id}-error`} className="bonsai-greenhouse-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="bonsai-greenhouse-field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface ContentIconFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

function ContentIconField({ id, label, value, onChange, error }: ContentIconFieldProps) {
  const unknown = Boolean(value) && !HOME_ICONS.includes(value);
  return (
    <div className="bonsai-greenhouse-field">
      <label htmlFor={id}>{label}</label>
      <div className="bonsai-greenhouse-content-icon-field">
        <select
          id={id}
          className="bonsai-greenhouse-select"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
        >
          <option value="">Elegí un icono…</option>
          {unknown && <option value={value}>{value} (no permitido)</option>}
          {HOME_ICONS.map((icon) => (
            <option key={icon} value={icon}>
              {icon}
            </option>
          ))}
        </select>
        <span className="bonsai-greenhouse-content-icon-preview" aria-hidden="true">
          <span className={`icon ${value || 'icon-images'}`} />
        </span>
      </div>
      {error ? (
        <p id={`${id}-error`} className="bonsai-greenhouse-field-error" role="alert">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="bonsai-greenhouse-field-hint">
          Elegí un icono del set del template.
        </p>
      )}
    </div>
  );
}

interface ContentImageFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  onPick: () => void;
}

function ContentImageField({ id, label, value, error, onPick }: ContentImageFieldProps) {
  return (
    <div className="bonsai-greenhouse-field is-full">
      <span className="bonsai-greenhouse-label">{label}</span>
      <div className="bonsai-greenhouse-content-image-field">
        {value ? (
          <img
            className="bonsai-greenhouse-content-image-thumb"
            src={value}
            alt=""
            loading="lazy"
          />
        ) : (
          <span className="bonsai-greenhouse-content-image-thumb is-empty" aria-hidden="true">
            <span className="icon icon-images" />
          </span>
        )}
        <div className="bonsai-greenhouse-content-image-meta">
          <span className="bonsai-greenhouse-content-image-path">
            {value || 'Ninguna imagen seleccionada'}
          </span>
          <button
            type="button"
            className="tf-btn secondary bonsai-greenhouse-link-btn"
            onClick={onPick}
            aria-describedby={error ? `${id}-error` : undefined}
          >
            <span className="icon icon-images" aria-hidden="true" />
            {value ? 'Cambiar imagen' : 'Elegir imagen'}
          </button>
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="bonsai-greenhouse-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface ContentItemCardProps {
  title: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  onFocus?: () => void;
  children: ReactNode;
}

function ContentItemCard({
  title,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onRemove,
  onFocus,
  children,
}: ContentItemCardProps) {
  const lowerTitle = title.toLocaleLowerCase('es');
  return (
    <li className="bonsai-greenhouse-content-item" onFocus={onFocus}>
      <div className="bonsai-greenhouse-content-item-head">
        <h4 className="bonsai-greenhouse-content-item-title">{title}</h4>
        <div className="bonsai-greenhouse-row-actions">
          <button
            type="button"
            className="bonsai-greenhouse-row-btn"
            onClick={onMoveUp}
            disabled={!canMoveUp}
            aria-label={`Subir ${lowerTitle}`}
          >
            Subir
          </button>
          <button
            type="button"
            className="bonsai-greenhouse-row-btn"
            onClick={onMoveDown}
            disabled={!canMoveDown}
            aria-label={`Bajar ${lowerTitle}`}
          >
            Bajar
          </button>
          <button
            type="button"
            className="bonsai-greenhouse-row-btn is-danger"
            onClick={onRemove}
            aria-label={`Eliminar ${lowerTitle}`}
          >
            Eliminar
          </button>
        </div>
      </div>
      {children}
    </li>
  );
}

interface CollectionHeaderProps {
  title: string;
  hint: string;
  addLabel: string;
  onAdd: () => void;
}

function CollectionHeader({ title, hint, addLabel, onAdd }: CollectionHeaderProps) {
  return (
    <div className="bonsai-greenhouse-content-collection-head">
      <div>
        <h4 className="bonsai-greenhouse-content-collection-title">{title}</h4>
        <p className="bonsai-greenhouse-field-hint">{hint}</p>
      </div>
      <button
        type="button"
        className="tf-btn secondary bonsai-greenhouse-link-btn"
        onClick={onAdd}
      >
        <span className="icon icon-plus" aria-hidden="true" />
        {addLabel}
      </button>
    </div>
  );
}

function EmptyCollectionNotice({ children }: { children: ReactNode }) {
  return (
    <p className="bonsai-greenhouse-inline-notice bonsai-greenhouse-content-empty-notice" role="status">
      {children}
    </p>
  );
}

interface HeroEditorProps {
  slides: HeroSlide[];
  errors: HomeValidationErrors;
  onChange: (slides: HeroSlide[]) => void;
  onClearError: (...paths: string[]) => void;
  onClearSectionErrors: () => void;
  onPickImage: (index: number) => void;
  onSelectSlide: (index: number) => void;
}

function HeroEditor({
  slides,
  errors,
  onChange,
  onClearError,
  onClearSectionErrors,
  onPickImage,
  onSelectSlide,
}: HeroEditorProps) {
  const updateSlide = (
    index: number,
    patch: Partial<HeroSlide>,
    field: keyof HeroSlide,
  ) => {
    onChange(slides.map((slide, slideIndex) => (slideIndex === index ? { ...slide, ...patch } : slide)));
    onClearError(`hero.${index}.${field}`);
  };

  const addSlide = () => {
    const next: HeroSlide = {
      id: uniqueItemId('hero', slides),
      image: '',
      title: '',
      highlight: '',
      subtitle: '',
      alt: '',
    };
    onChange([...slides, next]);
    onClearSectionErrors();
    onSelectSlide(slides.length);
  };

  const removeSlide = (index: number) => {
    onChange(slides.filter((_, slideIndex) => slideIndex !== index));
    onClearSectionErrors();
  };

  const moveSlide = (index: number, direction: -1 | 1) => {
    onChange(moveItem(slides, index, direction));
    onClearSectionErrors();
  };

  return (
    <>
      <CollectionHeader
        title={`Diapositivas (${slides.length})`}
        hint="Cada diapositiva define una variante del hero. El orden se respeta al guardar."
        addLabel="Agregar diapositiva"
        onAdd={addSlide}
      />
      {slides.length === 0 ? (
        <EmptyCollectionNotice>
          La lista de diapositivas está vacía. Agregá al menos una para poder guardar.
        </EmptyCollectionNotice>
      ) : (
        <ol className="bonsai-greenhouse-content-items">
          {slides.map((slide, index) => {
            const path = `hero.${index}`;
            return (
              <ContentItemCard
                key={slide.id}
                title={`Diapositiva ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < slides.length - 1}
                onMoveUp={() => moveSlide(index, -1)}
                onMoveDown={() => moveSlide(index, 1)}
                onRemove={() => removeSlide(index)}
                onFocus={() => onSelectSlide(index)}
              >
                <div className="bonsai-greenhouse-form-grid">
                  <ContentImageField
                    id={`content-hero-image-${index}`}
                    label="Imagen de fondo *"
                    value={slide.image}
                    error={errors[`${path}.image`]}
                    onPick={() => onPickImage(index)}
                  />
                  <ContentTextField
                    id={`content-hero-title-${index}`}
                    label="Título *"
                    value={slide.title}
                    onChange={(value) => updateSlide(index, { title: value }, 'title')}
                    error={errors[`${path}.title`]}
                    placeholder="Ej.: Encuentra tu"
                  />
                  <ContentTextField
                    id={`content-hero-highlight-${index}`}
                    label="Palabra destacada *"
                    value={slide.highlight}
                    onChange={(value) => updateSlide(index, { highlight: value }, 'highlight')}
                    error={errors[`${path}.highlight`]}
                    placeholder="Ej.: Bonsái ideal"
                  />
                  <div className="bonsai-greenhouse-field is-full">
                    <ContentTextField
                      id={`content-hero-subtitle-${index}`}
                      label="Subtítulo *"
                      value={slide.subtitle}
                      onChange={(value) => updateSlide(index, { subtitle: value }, 'subtitle')}
                      error={errors[`${path}.subtitle`]}
                      multiline
                    />
                  </div>
                  <div className="bonsai-greenhouse-field is-full">
                    <ContentTextField
                      id={`content-hero-alt-${index}`}
                      label="Texto alternativo *"
                      value={slide.alt}
                      onChange={(value) => updateSlide(index, { alt: value }, 'alt')}
                      error={errors[`${path}.alt`]}
                      hint="Describe la imagen para lectores de pantalla."
                    />
                  </div>
                </div>
              </ContentItemCard>
            );
          })}
        </ol>
      )}
    </>
  );
}

interface ServicesEditorProps {
  services: ServiceItem[];
  errors: HomeValidationErrors;
  onChange: (services: ServiceItem[]) => void;
  onClearError: (...paths: string[]) => void;
  onClearSectionErrors: () => void;
}

function ServicesEditor({
  services,
  errors,
  onChange,
  onClearError,
  onClearSectionErrors,
}: ServicesEditorProps) {
  const updateService = (
    index: number,
    patch: Partial<ServiceItem>,
    field: keyof ServiceItem,
  ) => {
    onChange(
      services.map((service, serviceIndex) =>
        serviceIndex === index ? { ...service, ...patch } : service,
      ),
    );
    onClearError(`services.${index}.${field}`);
  };

  const addService = () => {
    const next: ServiceItem = {
      id: uniqueItemId('srv', services),
      icon: 'icon-hand',
      title: '',
      description: '',
    };
    onChange([...services, next]);
    onClearSectionErrors();
  };

  const removeService = (index: number) => {
    onChange(services.filter((_, serviceIndex) => serviceIndex !== index));
    onClearSectionErrors();
  };

  const moveService = (index: number, direction: -1 | 1) => {
    onChange(moveItem(services, index, direction));
    onClearSectionErrors();
  };

  return (
    <>
      <CollectionHeader
        title={`Servicios (${services.length})`}
        hint="Cada servicio muestra un icono, título y descripción en la Home."
        addLabel="Agregar servicio"
        onAdd={addService}
      />
      {services.length === 0 ? (
        <EmptyCollectionNotice>
          La lista de servicios está vacía. Agregá al menos uno para poder guardar.
        </EmptyCollectionNotice>
      ) : (
        <ol className="bonsai-greenhouse-content-items">
          {services.map((service, index) => {
            const path = `services.${index}`;
            return (
              <ContentItemCard
                key={service.id}
                title={`Servicio ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < services.length - 1}
                onMoveUp={() => moveService(index, -1)}
                onMoveDown={() => moveService(index, 1)}
                onRemove={() => removeService(index)}
              >
                <div className="bonsai-greenhouse-form-grid">
                  <ContentIconField
                    id={`content-service-icon-${index}`}
                    label="Icono *"
                    value={service.icon}
                    onChange={(value) => updateService(index, { icon: value }, 'icon')}
                    error={errors[`${path}.icon`]}
                  />
                  <ContentTextField
                    id={`content-service-title-${index}`}
                    label="Título *"
                    value={service.title}
                    onChange={(value) => updateService(index, { title: value }, 'title')}
                    error={errors[`${path}.title`]}
                  />
                  <div className="bonsai-greenhouse-field is-full">
                    <ContentTextField
                      id={`content-service-description-${index}`}
                      label="Descripción *"
                      value={service.description}
                      onChange={(value) =>
                        updateService(index, { description: value }, 'description')
                      }
                      error={errors[`${path}.description`]}
                      multiline
                    />
                  </div>
                </div>
              </ContentItemCard>
            );
          })}
        </ol>
      )}
    </>
  );
}

interface CountersEditorProps {
  counters: CounterItem[];
  errors: HomeValidationErrors;
  onChange: (counters: CounterItem[]) => void;
  onClearError: (...paths: string[]) => void;
  onClearSectionErrors: () => void;
}

function CountersEditor({
  counters,
  errors,
  onChange,
  onClearError,
  onClearSectionErrors,
}: CountersEditorProps) {
  const updateCounter = (
    index: number,
    patch: Partial<CounterItem>,
    field: keyof CounterItem,
  ) => {
    onChange(
      counters.map((counter, counterIndex) =>
        counterIndex === index ? { ...counter, ...patch } : counter,
      ),
    );
    onClearError(`counters.${index}.${field}`);
  };

  const addCounter = () => {
    const next: CounterItem = {
      id: uniqueItemId('cnt', counters),
      value: 0,
      label: '',
    };
    onChange([...counters, next]);
    onClearSectionErrors();
  };

  const removeCounter = (index: number) => {
    onChange(counters.filter((_, counterIndex) => counterIndex !== index));
    onClearSectionErrors();
  };

  const moveCounter = (index: number, direction: -1 | 1) => {
    onChange(moveItem(counters, index, direction));
    onClearSectionErrors();
  };

  return (
    <>
      <CollectionHeader
        title={`Contadores (${counters.length})`}
        hint="Los contadores aceptan valores enteros mayores o iguales a 0."
        addLabel="Agregar contador"
        onAdd={addCounter}
      />
      {counters.length === 0 ? (
        <EmptyCollectionNotice>
          La lista de contadores está vacía. Agregá al menos uno para poder guardar.
        </EmptyCollectionNotice>
      ) : (
        <ol className="bonsai-greenhouse-content-items">
          {counters.map((counter, index) => {
            const path = `counters.${index}`;
            const invalidValueError = errors[`${path}.value`];
            const valueId = `content-counter-value-${index}`;
            return (
              <ContentItemCard
                key={counter.id}
                title={`Contador ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < counters.length - 1}
                onMoveUp={() => moveCounter(index, -1)}
                onMoveDown={() => moveCounter(index, 1)}
                onRemove={() => removeCounter(index)}
              >
                <div className="bonsai-greenhouse-form-grid">
                  <div className="bonsai-greenhouse-field">
                    <label htmlFor={valueId}>Valor *</label>
                    <input
                      id={valueId}
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      className="bonsai-greenhouse-input"
                      value={Number.isFinite(counter.value) ? String(counter.value) : ''}
                      onChange={(event) => {
                        const raw = event.target.value;
                        const value = raw.trim() === '' ? Number.NaN : Number(raw);
                        updateCounter(index, { value }, 'value');
                      }}
                      aria-required="true"
                      aria-invalid={Boolean(invalidValueError)}
                      aria-describedby={
                        invalidValueError
                          ? `${valueId}-error`
                          : `${valueId}-hint`
                      }
                    />
                    {invalidValueError ? (
                      <p id={`${valueId}-error`} className="bonsai-greenhouse-field-error" role="alert">
                        {invalidValueError}
                      </p>
                    ) : (
                      <p id={`${valueId}-hint`} className="bonsai-greenhouse-field-hint">
                        Número entero mayor o igual a 0.
                      </p>
                    )}
                  </div>
                  <ContentTextField
                    id={`content-counter-label-${index}`}
                    label="Etiqueta *"
                    value={counter.label}
                    onChange={(value) => updateCounter(index, { label: value }, 'label')}
                    error={errors[`${path}.label`]}
                  />
                </div>
              </ContentItemCard>
            );
          })}
        </ol>
      )}
    </>
  );
}

interface BenefitsEditorProps {
  benefits: BenefitItem[];
  errors: HomeValidationErrors;
  onChange: (benefits: BenefitItem[]) => void;
  onClearError: (...paths: string[]) => void;
  onClearSectionErrors: () => void;
}

function BenefitsEditor({
  benefits,
  errors,
  onChange,
  onClearError,
  onClearSectionErrors,
}: BenefitsEditorProps) {
  const updateBenefit = (
    index: number,
    patch: Partial<BenefitItem>,
    field: keyof BenefitItem,
  ) => {
    onChange(
      benefits.map((benefit, benefitIndex) =>
        benefitIndex === index ? { ...benefit, ...patch } : benefit,
      ),
    );
    onClearError(`benefits.${index}.${field}`);
  };

  const addBenefit = () => {
    const next: BenefitItem = {
      id: uniqueItemId('ben', benefits),
      icon: 'icon-hand',
      title: '',
      description: '',
    };
    onChange([...benefits, next]);
    onClearSectionErrors();
  };

  const removeBenefit = (index: number) => {
    onChange(benefits.filter((_, benefitIndex) => benefitIndex !== index));
    onClearSectionErrors();
  };

  const moveBenefit = (index: number, direction: -1 | 1) => {
    onChange(moveItem(benefits, index, direction));
    onClearSectionErrors();
  };

  return (
    <>
      <CollectionHeader
        title={`Beneficios (${benefits.length})`}
        hint="Cada beneficio muestra un icono, título y descripción en la Home."
        addLabel="Agregar beneficio"
        onAdd={addBenefit}
      />
      {benefits.length === 0 ? (
        <EmptyCollectionNotice>
          La lista de beneficios está vacía. Agregá al menos uno para poder guardar.
        </EmptyCollectionNotice>
      ) : (
        <ol className="bonsai-greenhouse-content-items">
          {benefits.map((benefit, index) => {
            const path = `benefits.${index}`;
            return (
              <ContentItemCard
                key={benefit.id}
                title={`Beneficio ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < benefits.length - 1}
                onMoveUp={() => moveBenefit(index, -1)}
                onMoveDown={() => moveBenefit(index, 1)}
                onRemove={() => removeBenefit(index)}
              >
                <div className="bonsai-greenhouse-form-grid">
                  <ContentIconField
                    id={`content-benefit-icon-${index}`}
                    label="Icono *"
                    value={benefit.icon}
                    onChange={(value) => updateBenefit(index, { icon: value }, 'icon')}
                    error={errors[`${path}.icon`]}
                  />
                  <ContentTextField
                    id={`content-benefit-title-${index}`}
                    label="Título *"
                    value={benefit.title}
                    onChange={(value) => updateBenefit(index, { title: value }, 'title')}
                    error={errors[`${path}.title`]}
                  />
                  <div className="bonsai-greenhouse-field is-full">
                    <ContentTextField
                      id={`content-benefit-description-${index}`}
                      label="Descripción *"
                      value={benefit.description}
                      onChange={(value) =>
                        updateBenefit(index, { description: value }, 'description')
                      }
                      error={errors[`${path}.description`]}
                      multiline
                    />
                  </div>
                </div>
              </ContentItemCard>
            );
          })}
        </ol>
      )}
    </>
  );
}

interface TeamEditorProps {
  team: TeamMember[];
  errors: HomeValidationErrors;
  onChange: (team: TeamMember[]) => void;
  onClearError: (...paths: string[]) => void;
  onClearSectionErrors: () => void;
  onPickImage: (index: number) => void;
}

function TeamEditor({
  team,
  errors,
  onChange,
  onClearError,
  onClearSectionErrors,
  onPickImage,
}: TeamEditorProps) {
  const updateMember = (
    index: number,
    patch: Partial<TeamMember>,
    field: keyof TeamMember,
  ) => {
    onChange(
      team.map((member, memberIndex) =>
        memberIndex === index ? { ...member, ...patch } : member,
      ),
    );
    onClearError(`team.${index}.${field}`);
  };

  const addMember = () => {
    const next: TeamMember = {
      id: uniqueItemId('team', team),
      name: '',
      role: '',
      image: '',
      alt: '',
    };
    onChange([...team, next]);
    onClearSectionErrors();
  };

  const removeMember = (index: number) => {
    onChange(team.filter((_, memberIndex) => memberIndex !== index));
    onClearSectionErrors();
  };

  const moveMember = (index: number, direction: -1 | 1) => {
    onChange(moveItem(team, index, direction));
    onClearSectionErrors();
  };

  return (
    <>
      <CollectionHeader
        title={`Miembros (${team.length})`}
        hint="Cada miembro muestra su foto, nombre y rol en la sección Nosotros."
        addLabel="Agregar miembro"
        onAdd={addMember}
      />
      {team.length === 0 ? (
        <EmptyCollectionNotice>
          La lista de miembros está vacía. Agregá al menos uno para poder guardar.
        </EmptyCollectionNotice>
      ) : (
        <ol className="bonsai-greenhouse-content-items">
          {team.map((member, index) => {
            const path = `team.${index}`;
            return (
              <ContentItemCard
                key={member.id}
                title={`Miembro ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < team.length - 1}
                onMoveUp={() => moveMember(index, -1)}
                onMoveDown={() => moveMember(index, 1)}
                onRemove={() => removeMember(index)}
              >
                <div className="bonsai-greenhouse-form-grid">
                  <ContentTextField
                    id={`content-team-name-${index}`}
                    label="Nombre *"
                    value={member.name}
                    onChange={(value) => updateMember(index, { name: value }, 'name')}
                    error={errors[`${path}.name`]}
                  />
                  <ContentTextField
                    id={`content-team-role-${index}`}
                    label="Rol *"
                    value={member.role}
                    onChange={(value) => updateMember(index, { role: value }, 'role')}
                    error={errors[`${path}.role`]}
                  />
                  <ContentImageField
                    id={`content-team-image-${index}`}
                    label="Foto *"
                    value={member.image}
                    error={errors[`${path}.image`]}
                    onPick={() => onPickImage(index)}
                  />
                  <div className="bonsai-greenhouse-field is-full">
                    <ContentTextField
                      id={`content-team-alt-${index}`}
                      label="Texto alternativo *"
                      value={member.alt}
                      onChange={(value) => updateMember(index, { alt: value }, 'alt')}
                      error={errors[`${path}.alt`]}
                      hint="Describe el retrato para lectores de pantalla."
                    />
                  </div>
                </div>
              </ContentItemCard>
            );
          })}
        </ol>
      )}
    </>
  );
}

interface PartnersEditorProps {
  partners: PartnerItem[];
  errors: HomeValidationErrors;
  onChange: (partners: PartnerItem[]) => void;
  onClearError: (...paths: string[]) => void;
  onClearSectionErrors: () => void;
}

function PartnersEditor({
  partners,
  errors,
  onChange,
  onClearError,
  onClearSectionErrors,
}: PartnersEditorProps) {
  const updatePartner = (index: number, name: string) => {
    onChange(
      partners.map((partner, partnerIndex) =>
        partnerIndex === index ? { ...partner, name } : partner,
      ),
    );
    onClearError(`partners.${index}.name`);
  };

  const addPartner = () => {
    const next: PartnerItem = {
      id: uniqueItemId('par', partners),
      name: '',
    };
    onChange([...partners, next]);
    onClearSectionErrors();
  };

  const removePartner = (index: number) => {
    onChange(partners.filter((_, partnerIndex) => partnerIndex !== index));
    onClearSectionErrors();
  };

  const movePartner = (index: number, direction: -1 | 1) => {
    onChange(moveItem(partners, index, direction));
    onClearSectionErrors();
  };

  return (
    <>
      <CollectionHeader
        title={`Socios (${partners.length})`}
        hint="El orden se conserva en la vista previa y en el carrusel de la Home."
        addLabel="Agregar socio"
        onAdd={addPartner}
      />
      {partners.length === 0 ? (
        <EmptyCollectionNotice>
          La lista de socios está vacía. Agregá al menos uno para poder guardar.
        </EmptyCollectionNotice>
      ) : (
        <ol className="bonsai-greenhouse-content-items">
          {partners.map((partner, index) => {
            const path = `partners.${index}`;
            return (
              <ContentItemCard
                key={partner.id}
                title={`Socio ${index + 1}`}
                canMoveUp={index > 0}
                canMoveDown={index < partners.length - 1}
                onMoveUp={() => movePartner(index, -1)}
                onMoveDown={() => movePartner(index, 1)}
                onRemove={() => removePartner(index)}
              >
                <div className="bonsai-greenhouse-form-grid">
                  <div className="bonsai-greenhouse-field is-full">
                    <ContentTextField
                      id={`content-partner-name-${index}`}
                      label="Nombre del socio *"
                      value={partner.name}
                      onChange={(value) => updatePartner(index, value)}
                      error={errors[`${path}.name`]}
                      placeholder="Ej.: Vivero Andino"
                    />
                  </div>
                </div>
              </ContentItemCard>
            );
          })}
        </ol>
      )}
    </>
  );
}

interface ContactEditorProps {
  contact: ContactInfo;
  errors: HomeValidationErrors;
  onChange: (contact: ContactInfo) => void;
  onClearError: (...paths: string[]) => void;
}

function ContactEditor({
  contact,
  errors,
  onChange,
  onClearError,
}: ContactEditorProps) {
  const updateContact = (field: keyof ContactInfo, value: string) => {
    onChange({ ...contact, [field]: value });
    onClearError(`contact.${field}`);
  };

  return (
    <div className="bonsai-greenhouse-form-grid">
      <div className="bonsai-greenhouse-field is-full">
        <ContentTextField
          id="content-contact-description"
          label="Descripción *"
          value={contact.description}
          onChange={(value) => updateContact('description', value)}
          error={errors['contact.description']}
          multiline
        />
      </div>
      <div className="bonsai-greenhouse-field is-full">
        <ContentTextField
          id="content-contact-address"
          label="Dirección *"
          value={contact.address}
          onChange={(value) => updateContact('address', value)}
          error={errors['contact.address']}
        />
      </div>
      <ContentTextField
        id="content-contact-phone"
        label="Teléfono *"
        type="tel"
        inputMode="tel"
        value={contact.phone}
        onChange={(value) => updateContact('phone', value)}
        error={errors['contact.phone']}
      />
      <ContentTextField
        id="content-contact-email"
        label="Email *"
        type="email"
        inputMode="email"
        value={contact.email}
        onChange={(value) => updateContact('email', value)}
        error={errors['contact.email']}
        hint="Se usa en los enlaces mailto: del Footer y de /cuenta."
      />
    </div>
  );
}

export function ContentSection({ content, onRefresh }: ContentSectionProps) {
  const { db } = useStore();
  const { toast } = useToast();

  const [activeKey, setActiveKey] = useState<HomeSectionKey>('hero');
  const [draft, setDraft] = useState<HomeContent>(() => cloneHomeContent(content));
  const [errors, setErrors] = useState<HomeValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState<HomeSectionKey | null>(null);
  const [heroPreviewIndex, setHeroPreviewIndex] = useState(0);
  const [pickerTarget, setPickerTarget] = useState<
    { key: 'hero' | 'team'; index: number } | null
  >(null);

  const activeLabel = HOME_SECTION_LABELS[activeKey];
  const activeNumber = HOME_SECTION_KEYS.indexOf(activeKey) + 1;
  const draftSection = draft[activeKey];
  const persistedSection = content[activeKey];
  const dirty = useMemo(
    () => JSON.stringify(draftSection) !== JSON.stringify(persistedSection),
    [draftSection, persistedSection],
  );

  useEffect(() => {
    if (draft.hero.length === 0) {
      if (heroPreviewIndex !== 0) setHeroPreviewIndex(0);
      return;
    }
    if (heroPreviewIndex > draft.hero.length - 1) {
      setHeroPreviewIndex(draft.hero.length - 1);
    }
  }, [draft.hero.length, heroPreviewIndex]);

  const previewContent = useMemo<HomeContent>(() => {
    const next = { ...content };
    switch (activeKey) {
      case 'hero':
        next.hero = draft.hero;
        break;
      case 'services':
        next.services = draft.services;
        break;
      case 'counters':
        next.counters = draft.counters;
        break;
      case 'benefits':
        next.benefits = draft.benefits;
        break;
      case 'team':
        next.team = draft.team;
        break;
      case 'partners':
        next.partners = draft.partners;
        break;
      case 'contact':
        next.contact = draft.contact;
        break;
    }
    return next;
  }, [activeKey, content, draft]);

  const updateSection = <K extends HomeSectionKey>(key: K, value: HomeContent[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const clearError = (...paths: string[]) => {
    setErrors((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const path of paths) {
        if (path in next) {
          delete next[path];
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  };

  const clearCurrentErrors = () => {
    setErrors((previous) => {
      let changed = false;
      const next: HomeValidationErrors = {};
      for (const [path, message] of Object.entries(previous)) {
        if (path === activeKey || path.startsWith(`${activeKey}.`)) {
          changed = true;
          continue;
        }
        next[path] = message;
      }
      return changed ? next : previous;
    });
  };

  const performSwitch = (key: HomeSectionKey) => {
    const fresh = cloneHomeContent(content);
    setActiveKey(key);
    setDraft(fresh);
    setErrors({});
    setSwitchTarget(null);
    setHeroPreviewIndex(0);
  };

  const requestSwitch = (key: HomeSectionKey) => {
    if (key === activeKey) return;
    if (dirty) {
      setSwitchTarget(key);
      return;
    }
    performSwitch(key);
  };

  const confirmSwitch = () => {
    if (switchTarget) performSwitch(switchTarget);
  };

  const confirmDiscard = () => {
    const fresh = cloneHomeContent(content);
    setDraft((previous) => ({ ...previous, [activeKey]: fresh[activeKey] }));
    setErrors({});
    setDiscardOpen(false);
    toast.info(`Se descartaron los cambios de ${activeLabel}.`);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    if (!db) {
      toast.error('El almacenamiento local aún no está listo. Intentá nuevamente.');
      return;
    }
    const validation = validateHomeSection(activeKey, draft[activeKey]);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      toast.error(firstValidationMessage(validation));
      return;
    }
    setSaving(true);
    setErrors({});
    let next: HomeContent;
    try {
      const valueToSave = cloneHomeContent(draft)[activeKey];
      next = await saveHomeSection(db, activeKey, valueToSave);
    } catch (error) {
      if (error instanceof HomeContentError) setErrors(error.errors);
      toast.error(commerceErrorMessage(error, 'No se pudo guardar la sección.'));
      setSaving(false);
      return;
    }
    setDraft(cloneHomeContent(next));
    try {
      await onRefresh();
      toast.success(`Sección ${activeLabel} guardada.`);
    } catch {
      toast.error('La sección se guardó, pero no se pudo actualizar la vista pública. Recargá la página.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickerConfirm = (refs: string[]) => {
    if (!pickerTarget) return;
    const image = refs[0] ?? '';
    const { key, index } = pickerTarget;
    if (key === 'hero') {
      setDraft((previous) => ({
        ...previous,
        hero: previous.hero.map((slide, slideIndex) =>
          slideIndex === index ? { ...slide, image } : slide,
        ),
      }));
      clearError(`hero.${index}.image`);
      setHeroPreviewIndex(index);
    } else {
      setDraft((previous) => ({
        ...previous,
        team: previous.team.map((member, memberIndex) =>
          memberIndex === index ? { ...member, image } : member,
        ),
      }));
      clearError(`team.${index}.image`);
    }
    setPickerTarget(null);
  };

  const pickerValue =
    pickerTarget === null
      ? []
      : pickerTarget.key === 'hero'
        ? draft.hero[pickerTarget.index]?.image
          ? [draft.hero[pickerTarget.index].image]
          : []
        : draft.team[pickerTarget.index]?.image
          ? [draft.team[pickerTarget.index].image]
          : [];

  const renderEditor = () => {
    switch (activeKey) {
      case 'hero':
        return (
          <HeroEditor
            slides={draft.hero}
            errors={errors}
            onChange={(slides) => updateSection('hero', slides)}
            onClearError={clearError}
            onClearSectionErrors={clearCurrentErrors}
            onPickImage={(index) => setPickerTarget({ key: 'hero', index })}
            onSelectSlide={setHeroPreviewIndex}
          />
        );
      case 'services':
        return (
          <ServicesEditor
            services={draft.services}
            errors={errors}
            onChange={(services) => updateSection('services', services)}
            onClearError={clearError}
            onClearSectionErrors={clearCurrentErrors}
          />
        );
      case 'counters':
        return (
          <CountersEditor
            counters={draft.counters}
            errors={errors}
            onChange={(counters) => updateSection('counters', counters)}
            onClearError={clearError}
            onClearSectionErrors={clearCurrentErrors}
          />
        );
      case 'benefits':
        return (
          <BenefitsEditor
            benefits={draft.benefits}
            errors={errors}
            onChange={(benefits) => updateSection('benefits', benefits)}
            onClearError={clearError}
            onClearSectionErrors={clearCurrentErrors}
          />
        );
      case 'team':
        return (
          <TeamEditor
            team={draft.team}
            errors={errors}
            onChange={(team) => updateSection('team', team)}
            onClearError={clearError}
            onClearSectionErrors={clearCurrentErrors}
            onPickImage={(index) => setPickerTarget({ key: 'team', index })}
          />
        );
      case 'partners':
        return (
          <PartnersEditor
            partners={draft.partners}
            errors={errors}
            onChange={(partners) => updateSection('partners', partners)}
            onClearError={clearError}
            onClearSectionErrors={clearCurrentErrors}
          />
        );
      case 'contact':
        return (
          <ContactEditor
            contact={draft.contact}
            errors={errors}
            onChange={(contact) => updateSection('contact', contact)}
            onClearError={clearError}
          />
        );
    }
  };

  const activeError = errors[activeKey];

  return (
    <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-content-title">
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Home</p>
          <h2 id="greenhouse-content-title" className="bonsai-greenhouse-section-title">
            Contenido
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Editá cada sección de la Home con su propia vista previa y guardado. Los cambios
            sin guardar no alteran la tienda pública hasta que pulsás «Guardar sección».
          </p>
        </div>
      </div>

      <nav
        className="bonsai-greenhouse-content-subnav"
        aria-label="Subsecciones de contenido de la Home"
      >
        {HOME_SECTION_KEYS.map((key) => {
          const isActive = key === activeKey;
          return (
            <button
              key={key}
              type="button"
              className={`bonsai-greenhouse-content-subnav-item${isActive ? ' is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => requestSwitch(key)}
            >
              {HOME_SECTION_LABELS[key]}
              {isActive && dirty && (
                <>
                  <span className="bonsai-greenhouse-content-dirty-dot" aria-hidden="true" />
                  <span className="bonsai-greenhouse-visually-hidden">
                    (cambios sin guardar)
                  </span>
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div className="bonsai-greenhouse-card bonsai-greenhouse-content-editor-card">
        <header className="bonsai-greenhouse-content-editor-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">
              Subsección {activeNumber} de {HOME_SECTION_KEYS.length}
            </p>
            <h3 className="bonsai-greenhouse-content-editor-title">{activeLabel}</h3>
            <p className="bonsai-greenhouse-muted mt-6">{SECTION_DESCRIPTIONS[activeKey]}</p>
          </div>
          <span
            className={`bonsai-greenhouse-pill ${dirty ? 'is-warning' : 'is-success'}`}
            role="status"
          >
            {dirty ? 'Cambios sin guardar' : 'Sin cambios pendientes'}
          </span>
        </header>

        <form className="bonsai-greenhouse-content-form" onSubmit={handleSave} noValidate>
          <fieldset className="bonsai-greenhouse-content-fieldset" disabled={saving}>
            {activeError && (
              <p
                className="bonsai-greenhouse-field-error bonsai-greenhouse-content-section-error"
                role="alert"
              >
                {activeError}
              </p>
            )}
            {renderEditor()}
          </fieldset>

          <div className="bonsai-greenhouse-content-actions">
            <button
              type="submit"
              className="tf-btn primary"
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? 'Guardando…' : 'Guardar sección'}
            </button>
            <button
              type="button"
              className="tf-btn secondary"
              onClick={() => setDiscardOpen(true)}
              disabled={saving || !dirty}
            >
              Descartar cambios
            </button>
            <span className="bonsai-greenhouse-content-save-hint" role="status">
              {dirty
                ? 'Los cambios todavía no se publicaron en la tienda.'
                : 'La sección coincide con el contenido publicado.'}
            </span>
          </div>
        </form>
      </div>

      <div
        className="bonsai-greenhouse-card bonsai-greenhouse-content-preview-card"
        aria-labelledby="greenhouse-content-preview-title"
      >
        <div className="bonsai-greenhouse-content-preview-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">Vista previa</p>
            <h3
              id="greenhouse-content-preview-title"
              className="bonsai-greenhouse-content-editor-title"
            >
              {activeLabel} en la Home
            </h3>
            <p className="bonsai-greenhouse-muted mt-6">
              Refleja el borrador actual con los estilos reales. No guarda ni modifica la
              tienda pública hasta pulsar «Guardar sección».
            </p>
          </div>
          {dirty && (
            <span className="bonsai-greenhouse-pill is-warning">Cambios sin guardar</span>
          )}
        </div>
        {activeKey === 'hero' && draft.hero.length > 0 && (
          <div
            className="bonsai-greenhouse-content-preview-slides"
            role="group"
            aria-label="Diapositiva del hero para la vista previa"
          >
            <span className="bonsai-greenhouse-content-preview-slides-label">
              Diapositiva visible:
            </span>
            {draft.hero.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                className={`bonsai-greenhouse-content-preview-slide-btn${
                  index === heroPreviewIndex ? ' is-active' : ''
                }`}
                aria-pressed={index === heroPreviewIndex}
                onClick={() => setHeroPreviewIndex(index)}
              >
                {index + 1}
                <span className="bonsai-greenhouse-visually-hidden">
                  {` — ${slide.highlight.trim() || `Diapositiva ${index + 1}`}`}
                </span>
              </button>
            ))}
          </div>
        )}
        <div
          className="bonsai-greenhouse-content-preview-stage"
          role="region"
          aria-label={`Vista previa de ${activeLabel}`}
        >
          <div className="bonsai-greenhouse-content-preview-canvas" inert={true}>
            <ContentPreview
              section={activeKey}
              content={previewContent}
              heroSlideIndex={heroPreviewIndex}
            />
          </div>
        </div>
      </div>

      <Modal
        open={switchTarget !== null}
        id="adminContentSwitchModal"
        titleId="adminContentSwitchModalTitle"
        onClose={() => setSwitchTarget(null)}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        {switchTarget && (
          <div className="bonsai-greenhouse-confirm">
            <h3 className="bonsai-greenhouse-modal-title" id="adminContentSwitchModalTitle">
              Cambiar de subsección
            </h3>
            <p className="mt-12">
              Tenés cambios sin guardar en <strong>{activeLabel}</strong>. Para abrir{' '}
              <strong>{HOME_SECTION_LABELS[switchTarget]}</strong> se descartarán esos cambios
              y volverán los valores publicados.
            </p>
            <div className="bonsai-greenhouse-form-actions mt-20">
              <button
                type="button"
                className="tf-btn primary bonsai-greenhouse-danger-btn"
                onClick={confirmSwitch}
              >
                Descartar y cambiar
              </button>
              <button
                type="button"
                className="tf-btn secondary"
                onClick={() => setSwitchTarget(null)}
              >
                Permanecer aquí
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={discardOpen}
        id="adminContentDiscardModal"
        titleId="adminContentDiscardModalTitle"
        onClose={() => setDiscardOpen(false)}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        <div className="bonsai-greenhouse-confirm">
          <h3 className="bonsai-greenhouse-modal-title" id="adminContentDiscardModalTitle">
            Descartar cambios en {activeLabel}
          </h3>
          <p className="mt-12">
            El editor y la vista previa vuelven a los valores persistidos de esta subsección.
            El contenido publicado no cambia.
          </p>
          <div className="bonsai-greenhouse-form-actions mt-20">
            <button
              type="button"
              className="tf-btn primary bonsai-greenhouse-danger-btn"
              onClick={confirmDiscard}
            >
              Descartar cambios
            </button>
            <button
              type="button"
              className="tf-btn secondary"
              onClick={() => setDiscardOpen(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      </Modal>

      <MediaPicker
        open={pickerTarget !== null}
        id="contentImagePicker"
        title={pickerTarget?.key === 'team' ? 'Elegir foto del equipo' : 'Elegir imagen del hero'}
        value={pickerValue}
        onConfirm={handlePickerConfirm}
        onClose={() => setPickerTarget(null)}
      />
    </section>
  );
}
