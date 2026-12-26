import { useEffect, useState, type FormEvent } from 'react';
import type { Category, Difficulty, Product } from '../types';
import { Modal } from './Modal';
import { MediaPicker } from './admin/MediaPicker';
import { SLUG_RE, slugify } from '../lib/editorial';
import { validateImageRef } from '../lib/media';

interface ProductFormProps {
  open: boolean;
  initial: Product | null;
  categories: Category[];
  onClose: () => void;
  onSave: (product: Product) => Promise<void>;
}

interface FormState {
  name: string;
  slug: string;
  species: string;
  categoryId: string;
  price: string;
  compareAt: string;
  stock: string;
  difficulty: Difficulty;
  ageYears: string;
  heightCm: string;
  pot: string;
  description: string;
  images: string[];
  badges: string;
  featured: boolean;
}

type FormErrors = Partial<Record<keyof FormState, string>> & { form?: string };

const DIFFICULTIES: Difficulty[] = ['principiante', 'intermedio', 'avanzado'];

function toFormState(product: Product | null, categories: Category[]): FormState {
  if (!product) {
    return {
      name: '',
      slug: '',
      species: '',
      categoryId: categories[0]?.id ?? '',
      price: '',
      compareAt: '',
      stock: '0',
      difficulty: 'principiante',
      ageYears: '0',
      heightCm: '0',
      pot: '',
      description: '',
      images: [],
      badges: '',
      featured: false,
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    species: product.species,
    categoryId: product.categoryId,
    price: String(product.priceCents / 100),
    compareAt: product.compareAtCents !== undefined ? String(product.compareAtCents / 100) : '',
    stock: String(product.stock),
    difficulty: product.difficulty,
    ageYears: String(product.ageYears),
    heightCm: String(product.heightCm),
    pot: product.pot,
    description: product.description,
    images: [...product.images],
    badges: product.badges.join(', '),
    featured: product.featured === 1,
  };
}

function parseNonNegativeInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isSafeInteger(value) ? value : null;
}

function parseMoneyToCents(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0) return null;
  const cents = Math.round(value * 100);
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

export function ProductForm({ open, initial, categories, onClose, onSave }: ProductFormProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial, categories));
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toFormState(initial, categories));
      setSlugTouched(Boolean(initial));
      setErrors({});
      setSaving(false);
      setPickerOpen(false);
    }
    // Solo se reinicia al abrir el editor; cambiar `categories` mientras está
    // abierto no debe pisar lo que la persona ya escribió.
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

  const moveImage = (index: number, direction: -1 | 1) => {
    setForm((previous) => {
      const target = index + direction;
      if (target < 0 || target >= previous.images.length) return previous;
      const images = [...previous.images];
      [images[index], images[target]] = [images[target], images[index]];
      return { ...previous, images };
    });
    setErrors((previous) => ({ ...previous, images: undefined, form: undefined }));
  };

  const removeImage = (index: number) => {
    setForm((previous) => ({
      ...previous,
      images: previous.images.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!form.name.trim()) {
      nextErrors.name = 'Escribe el nombre del producto.';
    }
    if (!SLUG_RE.test(form.slug)) {
      nextErrors.slug = 'El slug solo puede contener letras minúsculas, números y guiones.';
    }
    if (!categories.some((category) => category.id === form.categoryId)) {
      nextErrors.categoryId = 'Elige una categoría válida.';
    }
    if (parseMoneyToCents(form.price) === null) {
      nextErrors.price = 'Escribe un precio válido (mayor o igual a 0).';
    }
    if (form.compareAt.trim() && parseMoneyToCents(form.compareAt) === null) {
      nextErrors.compareAt = 'Escribe un precio comparado válido o déjalo vacío.';
    }
    if (parseNonNegativeInteger(form.stock) === null) {
      nextErrors.stock = 'Escribe un stock entero mayor o igual a 0.';
    }
    if (!DIFFICULTIES.includes(form.difficulty)) {
      nextErrors.difficulty = 'Elige una dificultad válida.';
    }
    if (form.ageYears.trim() && parseNonNegativeInteger(form.ageYears) === null) {
      nextErrors.ageYears = 'Escribe una edad entera mayor o igual a 0.';
    }
    if (form.heightCm.trim() && parseNonNegativeInteger(form.heightCm) === null) {
      nextErrors.heightCm = 'Escribe una altura entera mayor o igual a 0.';
    }
    if (form.images.length === 0) {
      nextErrors.images = 'Agrega al menos una imagen para el producto.';
    } else {
      const invalidIndex = form.images.findIndex((image) => Boolean(validateImageRef(image)));
      if (invalidIndex >= 0) {
        const detail = validateImageRef(form.images[invalidIndex]) ?? 'referencia no válida';
        nextErrors.images = `La imagen ${invalidIndex + 1} no es válida: ${detail}`;
      }
    }
    return nextErrors;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const priceCents = parseMoneyToCents(form.price);
    const stock = parseNonNegativeInteger(form.stock);
    const compareAtCents = form.compareAt.trim()
      ? parseMoneyToCents(form.compareAt)
      : undefined;
    const ageYears = form.ageYears.trim() ? parseNonNegativeInteger(form.ageYears) : 0;
    const heightCm = form.heightCm.trim() ? parseNonNegativeInteger(form.heightCm) : 0;
    if (
      priceCents === null ||
      stock === null ||
      ageYears === null ||
      heightCm === null ||
      (compareAtCents === null && form.compareAt.trim())
    ) {
      return;
    }

    const now = new Date().toISOString();
    const product: Product = {
      id: initial?.id ?? '',
      slug: form.slug.trim(),
      name: form.name.trim(),
      species: form.species.trim(),
      categoryId: form.categoryId,
      priceCents,
      compareAtCents: compareAtCents ?? undefined,
      stock,
      badges: form.badges
        .split(',')
        .map((badge) => badge.trim())
        .filter(Boolean),
      difficulty: form.difficulty,
      ageYears,
      heightCm,
      pot: form.pot.trim(),
      description: form.description.trim(),
      images: [...form.images],
      care: initial?.care,
      featured: form.featured ? 1 : 0,
      rating: initial?.rating,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
      status: initial?.status ?? 'borrador',
    };

    setSaving(true);
    try {
      await onSave(product);
      onClose();
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : 'No se pudo guardar el producto.';
      setErrors(
        /slug/i.test(message)
          ? { slug: message }
          : /categoría/i.test(message)
            ? { categoryId: message }
            : { form: message },
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      id="adminProductModal"
      titleId="adminProductModalTitle"
      onClose={onClose}
      dialogClassName="bonsai-greenhouse-modal-dialog is-wide"
    >
      <div className="bonsai-greenhouse-modal-body bonsai-greenhouse-modal">
        <header className="bonsai-greenhouse-modal-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">
              {initial ? 'Catálogo · Editar' : 'Catálogo · Nuevo'}
            </p>
            <h2 className="bonsai-greenhouse-modal-title" id="adminProductModalTitle">
              {initial ? `Editar ${initial.name}` : 'Nuevo producto'}
            </h2>
            <p className="bonsai-greenhouse-muted mt-6">
              {initial
                ? `El producto está en estado “${initial.status}” y conservará ese estado al guardar.`
                : 'El producto se guardará como borrador: solo será visible en El invernadero hasta que lo publiques.'}
            </p>
          </div>
          <button
            type="button"
            className="bonsai-greenhouse-modal-close"
            onClick={onClose}
            aria-label="Cerrar formulario de producto"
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
              <label htmlFor="product-name">Nombre *</label>
              <input
                id="product-name"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="Ej.: Ficus Retusa"
                value={form.name}
                onChange={(event) => set('name', event.target.value)}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'product-name-error' : undefined}
                autoComplete="off"
              />
              {errors.name && (
                <p className="bonsai-greenhouse-field-error" id="product-name-error">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-slug">Slug *</label>
              <input
                id="product-slug"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="ej-ficus-retusa"
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  set('slug', event.target.value);
                }}
                aria-invalid={Boolean(errors.slug)}
                aria-describedby={errors.slug ? 'product-slug-error' : 'product-slug-help'}
                autoComplete="off"
              />
              {errors.slug ? (
                <p className="bonsai-greenhouse-field-error" id="product-slug-error">
                  {errors.slug}
                </p>
              ) : (
                <p className="bonsai-greenhouse-field-hint" id="product-slug-help">
                  Solo minúsculas, números y guiones; debe ser único.
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-categoryId">Categoría *</label>
              <select
                id="product-categoryId"
                className="bonsai-greenhouse-select"
                value={form.categoryId}
                onChange={(event) => set('categoryId', event.target.value)}
                aria-invalid={Boolean(errors.categoryId)}
                aria-describedby={errors.categoryId ? 'product-categoryId-error' : undefined}
              >
                {categories.length === 0 && <option value="">No hay categorías</option>}
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="bonsai-greenhouse-field-error" id="product-categoryId-error">
                  {errors.categoryId}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-species">Especie</label>
              <input
                id="product-species"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="Ficus retusa"
                value={form.species}
                onChange={(event) => set('species', event.target.value)}
              />
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-price">Precio (USD) *</label>
              <input
                id="product-price"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className="bonsai-greenhouse-input"
                placeholder="Ej.: 185.00"
                value={form.price}
                onChange={(event) => set('price', event.target.value)}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'product-price-error' : undefined}
              />
              {errors.price && (
                <p className="bonsai-greenhouse-field-error" id="product-price-error">
                  {errors.price}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-compareAt">Precio comparado (USD, opcional)</label>
              <input
                id="product-compareAt"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className="bonsai-greenhouse-input"
                placeholder="Ej.: 219.00"
                value={form.compareAt}
                onChange={(event) => set('compareAt', event.target.value)}
                aria-invalid={Boolean(errors.compareAt)}
                aria-describedby={errors.compareAt ? 'product-compareAt-error' : undefined}
              />
              {errors.compareAt && (
                <p className="bonsai-greenhouse-field-error" id="product-compareAt-error">
                  {errors.compareAt}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-stock">Stock *</label>
              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                className="bonsai-greenhouse-input"
                placeholder="Ej.: 4"
                value={form.stock}
                onChange={(event) => set('stock', event.target.value)}
                aria-invalid={Boolean(errors.stock)}
                aria-describedby={errors.stock ? 'product-stock-error' : undefined}
              />
              {errors.stock && (
                <p className="bonsai-greenhouse-field-error" id="product-stock-error">
                  {errors.stock}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-difficulty">Dificultad *</label>
              <select
                id="product-difficulty"
                className="bonsai-greenhouse-select"
                value={form.difficulty}
                onChange={(event) => set('difficulty', event.target.value as Difficulty)}
                aria-invalid={Boolean(errors.difficulty)}
              >
                <option value="principiante">Principiante</option>
                <option value="intermedio">Intermedio</option>
                <option value="avanzado">Avanzado</option>
              </select>
              {errors.difficulty && (
                <p className="bonsai-greenhouse-field-error">{errors.difficulty}</p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-ageYears">Edad (años)</label>
              <input
                id="product-ageYears"
                type="number"
                min="0"
                step="1"
                className="bonsai-greenhouse-input"
                value={form.ageYears}
                onChange={(event) => set('ageYears', event.target.value)}
                aria-invalid={Boolean(errors.ageYears)}
              />
              {errors.ageYears && (
                <p className="bonsai-greenhouse-field-error">{errors.ageYears}</p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-heightCm">Altura (cm)</label>
              <input
                id="product-heightCm"
                type="number"
                min="0"
                step="1"
                className="bonsai-greenhouse-input"
                value={form.heightCm}
                onChange={(event) => set('heightCm', event.target.value)}
                aria-invalid={Boolean(errors.heightCm)}
              />
              {errors.heightCm && (
                <p className="bonsai-greenhouse-field-error">{errors.heightCm}</p>
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-pot">Maceta</label>
              <input
                id="product-pot"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="Cerámica artesanal negra"
                value={form.pot}
                onChange={(event) => set('pot', event.target.value)}
              />
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="product-badges">Etiquetas (separadas por coma)</label>
              <input
                id="product-badges"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="Destacado, Nuevo"
                value={form.badges}
                onChange={(event) => set('badges', event.target.value)}
              />
            </div>

            <div className="bonsai-greenhouse-field is-full">
              <label htmlFor="product-description">Descripción</label>
              <textarea
                id="product-description"
                className="bonsai-greenhouse-textarea"
                rows={3}
                value={form.description}
                onChange={(event) => set('description', event.target.value)}
              />
            </div>

            <div className="bonsai-greenhouse-field is-full">
              <div className="bonsai-greenhouse-gallery-head">
                <div>
                  <span className="bonsai-greenhouse-label">Galería de imágenes *</span>
                  <p className="bonsai-greenhouse-field-hint">
                    La primera imagen es la principal. Usá las flechas para cambiar el orden.
                  </p>
                </div>
                <button
                  type="button"
                  className="tf-btn secondary bonsai-greenhouse-link-btn"
                  onClick={() => setPickerOpen(true)}
                >
                  <span className="icon icon-images" aria-hidden="true" />
                  Elegir imágenes
                </button>
              </div>
              {form.images.length === 0 ? (
                <p className="bonsai-greenhouse-gallery-empty">
                  Aún no agregaste imágenes. Abrí la biblioteca para elegir una o varias.
                </p>
              ) : (
                <ol className="bonsai-greenhouse-image-list">
                  {form.images.map((image, index) => (
                    <li key={`${image}-${index}`} className="bonsai-greenhouse-image-item">
                      <img
                        src={image}
                        alt={`Imagen ${index + 1} de ${form.name || 'producto'}`}
                        loading="lazy"
                      />
                      <div className="bonsai-greenhouse-image-meta">
                        <span className="bonsai-greenhouse-image-index">
                          {index === 0 ? 'Imagen principal' : `Imagen ${index + 1}`}
                        </span>
                        <code className="bonsai-greenhouse-image-path">{image}</code>
                        <div className="bonsai-greenhouse-image-actions">
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn"
                            onClick={() => moveImage(index, -1)}
                            disabled={index === 0}
                            aria-label={`Subir imagen ${index + 1}`}
                          >
                            Subir
                          </button>
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn"
                            onClick={() => moveImage(index, 1)}
                            disabled={index === form.images.length - 1}
                            aria-label={`Bajar imagen ${index + 1}`}
                          >
                            Bajar
                          </button>
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn is-danger"
                            onClick={() => removeImage(index)}
                            aria-label={`Quitar imagen ${index + 1}`}
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              {errors.images && (
                <p className="bonsai-greenhouse-field-error" role="alert">
                  {errors.images}
                </p>
              )}
            </div>

            <div className="bonsai-greenhouse-field is-full">
              <label className="bonsai-greenhouse-checkbox-row" htmlFor="product-featured">
                <input
                  type="checkbox"
                  id="product-featured"
                  checked={form.featured}
                  onChange={(event) => set('featured', event.target.checked)}
                />
                <span>Producto destacado (aparece primero en la Home y el catálogo)</span>
              </label>
            </div>
          </div>

          <div className="bonsai-greenhouse-form-actions bonsai-greenhouse-modal-actions">
            <button type="submit" className="tf-btn primary" disabled={saving} aria-busy={saving}>
              {saving ? 'Guardando…' : initial ? 'Guardar cambios' : 'Crear borrador'}
            </button>
            <button type="button" className="tf-btn secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
          </div>
        </form>

        <MediaPicker
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          mode="multiple"
          value={form.images}
          onConfirm={(refs) => {
            set('images', refs);
            setErrors((previous) => ({ ...previous, images: undefined }));
          }}
          title="Imágenes del producto"
          id="productMediaPicker"
        />
      </div>
    </Modal>
  );
}
