import { useEffect, useState, type FormEvent } from 'react';
import type { Category } from '../../types';
import { Modal } from '../Modal';
import { MediaPicker } from './MediaPicker';
import { SLUG_RE, slugify } from '../../lib/editorial';
import { validateImageRef } from '../../lib/media';

interface CategoryFormProps {
  open: boolean;
  initial: Category | null;
  defaultOrder?: number;
  onClose: () => void;
  onSave: (category: Category) => Promise<void>;
}

interface FormState {
  name: string;
  slug: string;
  description: string;
  image: string;
  order: string;
}

type FormErrors = Partial<Record<keyof FormState, string>> & { form?: string };

function toFormState(category: Category | null, defaultOrder: number): FormState {
  if (!category) {
    return {
      name: '',
      slug: '',
      description: '',
      image: '',
      order: String(defaultOrder),
    };
  }
  return {
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    order: String(category.order),
  };
}

export function CategoryForm({
  open,
  initial,
  defaultOrder = 0,
  onClose,
  onSave,
}: CategoryFormProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial, defaultOrder));
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toFormState(initial, defaultOrder));
      setSlugTouched(Boolean(initial));
      setErrors({});
      setSaving(false);
      setPickerOpen(false);
    }
    // Solo se reinicia al abrir el editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  const set = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((previous) => {
      const next = { ...previous, [field]: value };
      if (field === 'name' && !slugTouched) {
        next.slug = slugify(value as string);
      }
      return next;
    });
    setErrors((previous) => ({ ...previous, [field]: undefined, form: undefined }));
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Escribe el nombre de la categoría.';
    }
    if (!SLUG_RE.test(form.slug)) {
      nextErrors.slug = 'El slug solo puede contener letras minúsculas, números y guiones.';
    }
    if (!form.description.trim()) {
      nextErrors.description = 'Escribe una descripción para la categoría.';
    }
    if (!form.image.trim()) {
      nextErrors.image = 'Elige una imagen para la categoría.';
    } else {
      const imageError = validateImageRef(form.image);
      if (imageError) nextErrors.image = imageError;
    }
    if (!/^\d+$/.test(form.order.trim()) || !Number.isSafeInteger(Number(form.order))) {
      nextErrors.order = 'Escribe un orden entero mayor o igual a 0.';
    }
    return nextErrors;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const category: Category = {
      id: initial?.id ?? '',
      slug: form.slug.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      order: Number(form.order.trim()),
    };

    setSaving(true);
    try {
      await onSave(category);
      onClose();
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : 'No se pudo guardar la categoría.';
      setErrors(/slug/i.test(message) ? { slug: message } : { form: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      id="adminCategoryModal"
      titleId="adminCategoryModalTitle"
      onClose={onClose}
      dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
    >
      <div className="bonsai-greenhouse-modal-body bonsai-greenhouse-modal">
        <header className="bonsai-greenhouse-modal-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">
              {initial ? 'Categorías · Editar' : 'Categorías · Nueva'}
            </p>
            <h2 className="bonsai-greenhouse-modal-title" id="adminCategoryModalTitle">
              {initial ? `Editar ${initial.name}` : 'Nueva categoría'}
            </h2>
            <p className="bonsai-greenhouse-muted mt-6">
              Los cambios se reflejan en las tarjetas, filtros del catálogo, la Home y el
              formulario de productos.
            </p>
          </div>
          <button
            type="button"
            className="bonsai-greenhouse-modal-close"
            onClick={onClose}
            aria-label="Cerrar formulario de categoría"
            disabled={saving}
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={onSubmit} noValidate className="bonsai-greenhouse-form">
          {errors.form && (
            <p className="bonsai-greenhouse-field-error bonsai-greenhouse-form-error" role="alert">
              {errors.form}
            </p>
          )}

          <div className="bonsai-greenhouse-form-grid">
            <div className="bonsai-greenhouse-field">
              <label htmlFor="category-name">Nombre *</label>
              <input
                id="category-name"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="Ej.: Interior"
                value={form.name}
                onChange={(event) => set('name', event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'category-name-error' : undefined}
                autoComplete="off"
              />
              {errors.name && (
                <p className="bonsai-greenhouse-field-error" id="category-name-error">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="category-slug">Slug *</label>
              <input
                id="category-slug"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="ej-interior"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  set('slug', event.target.value);
                }}
                aria-invalid={Boolean(errors.slug)}
                aria-describedby={errors.slug ? 'category-slug-error' : undefined}
                autoComplete="off"
              />
              {errors.slug && (
                <p className="bonsai-greenhouse-field-error" id="category-slug-error">
                  {errors.slug}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field is-full">
              <label htmlFor="category-description">Descripción *</label>
              <textarea
                id="category-description"
                className="bonsai-greenhouse-textarea"
                rows={3}
                placeholder="Contá en pocas líneas qué reúne esta categoría."
                value={form.description}
                onChange={(event) => set('description', event.target.value)}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description ? 'category-description-error' : undefined
                }
              />
              {errors.description && (
                <p className="bonsai-greenhouse-field-error" id="category-description-error">
                  {errors.description}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="category-order">Orden *</label>
              <input
                id="category-order"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                className="bonsai-greenhouse-input"
                value={form.order}
                onChange={(event) => set('order', event.target.value)}
                aria-invalid={Boolean(errors.order)}
                aria-describedby={errors.order ? 'category-order-error' : 'category-order-help'}
              />
              {errors.order ? (
                <p className="bonsai-greenhouse-field-error" id="category-order-error">
                  {errors.order}
                </p>
              ) : (
                <p className="bonsai-greenhouse-field-hint" id="category-order-help">
                  Entero mayor o igual a 0; define la posición en filtros y listados.
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field is-full">
              <span className="bonsai-greenhouse-label">Imagen *</span>
              {form.image.trim() && !validateImageRef(form.image) ? (
                <div className="bonsai-greenhouse-category-image-preview">
                  <img
                    src={form.image}
                    alt="Vista previa de la imagen de la categoría"
                    loading="lazy"
                  />
                  <div className="bonsai-greenhouse-image-meta">
                    <code className="bonsai-greenhouse-image-path">{form.image}</code>
                    <div className="bonsai-greenhouse-image-actions">
                      <button
                        type="button"
                        className="tf-btn secondary bonsai-greenhouse-link-btn"
                        onClick={() => setPickerOpen(true)}
                      >
                        Cambiar imagen
                      </button>
                      <button
                        type="button"
                        className="bonsai-greenhouse-row-btn is-danger"
                        onClick={() => set('image', '')}
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bonsai-greenhouse-gallery-empty">
                  <span>Elegí una imagen de la biblioteca local o una URL válida.</span>
                  <button
                    type="button"
                    className="tf-btn secondary bonsai-greenhouse-link-btn mt-8"
                    onClick={() => setPickerOpen(true)}
                  >
                    <span className="icon icon-images" aria-hidden="true" />
                    Elegir imagen
                  </button>
                </div>
              )}
              {errors.image && (
                <p className="bonsai-greenhouse-field-error" role="alert">
                  {errors.image}
                </p>
              )}
            </div>
          </div>

          <div className="bonsai-greenhouse-form-actions bonsai-greenhouse-modal-actions">
            <button type="submit" className="tf-btn primary" disabled={saving} aria-busy={saving}>
              {saving ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear categoría'}
            </button>
            <button type="button" className="tf-btn secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
          </div>
        </form>

        <MediaPicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          mode="single"
          value={form.image ? [form.image] : []}
          onConfirm={(refs) => {
            set('image', refs[0] ?? '');
            setErrors((previous) => ({ ...previous, image: undefined }));
          }}
          title="Imagen de la categoría"
          id="categoryMediaPicker"
        />
      </div>
    </Modal>
  );
}
