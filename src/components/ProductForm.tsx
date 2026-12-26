import { useEffect, useState, type FormEvent } from 'react';
import type { Category, Difficulty, Product } from '../types';
import { Modal } from './Modal';
import { DEFAULT_PRODUCT_IMAGE } from '../lib/product';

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
  images: string;
  badges: string;
  featured: boolean;
}

type FormErrors = Partial<Record<keyof FormState, string>> & { form?: string };

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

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
      ageYears: '5',
      heightCm: '30',
      pot: '',
      description: '',
      images: DEFAULT_PRODUCT_IMAGE,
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
    images: product.images.join('\n'),
    badges: product.badges.join(', '),
    featured: product.featured === 1,
  };
}

export function ProductForm({ open, initial, categories, onClose, onSave }: ProductFormProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial, categories));
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toFormState(initial, categories));
      setSlugTouched(Boolean(initial));
      setErrors({});
      setSaving(false);
    }
  }, [open, initial, categories]);

  const set = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((previous) => {
      const next = { ...previous, [field]: value };
      if (field === 'name' && !slugTouched) {
        next.slug = slugify(value as string);
      }
      return next;
    });
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Escribe el nombre del producto.';
    if (!/^[a-z0-9-]+$/.test(form.slug)) {
      nextErrors.slug = 'El slug solo puede contener letras minúsculas, números y guiones.';
    }
    const price = Number(form.price);
    if (!form.price.trim() || !Number.isFinite(price) || price < 0) {
      nextErrors.price = 'Escribe un precio válido (mayor o igual a 0).';
    }
    if (form.compareAt.trim()) {
      const compare = Number(form.compareAt);
      if (!Number.isFinite(compare) || compare < 0) {
        nextErrors.compareAt = 'Escribe un precio comparado válido o déjalo vacío.';
      }
    }
    const stock = Number(form.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      nextErrors.stock = 'Escribe un stock entero mayor o igual a 0.';
    }
    if (!categories.some((category) => category.id === form.categoryId)) {
      nextErrors.categoryId = 'Elige una categoría válida.';
    }
    const images = form.images.split(/[\n,]+/).map((url) => url.trim()).filter(Boolean);
    if (images.length === 0) nextErrors.images = 'Agrega al menos una imagen (URL).';
    return nextErrors;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    const images = form.images.split(/[\n,]+/).map((url) => url.trim()).filter(Boolean);
    const product: Product = {
      id: initial?.id ?? '',
      slug: form.slug,
      name: form.name.trim(),
      species: form.species.trim(),
      categoryId: form.categoryId,
      priceCents: Math.round(Number(form.price) * 100),
      compareAtCents: form.compareAt.trim()
        ? Math.round(Number(form.compareAt) * 100)
        : undefined,
      stock: Number(form.stock),
      badges: form.badges.split(',').map((badge) => badge.trim()).filter(Boolean),
      difficulty: form.difficulty,
      ageYears: Number(form.ageYears) || 0,
      heightCm: Number(form.heightCm) || 0,
      pot: form.pot.trim(),
      description: form.description.trim(),
      images,
      care: initial?.care,
      featured: form.featured ? 1 : 0,
      rating: initial?.rating,
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    };

    setSaving(true);
    try {
      await onSave(product);
      onClose();
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'No se pudo guardar el producto.',
      });
    } finally {
      setSaving(false);
    }
  };

  const textField = (
    field: 'name' | 'slug' | 'species' | 'pot' | 'price' | 'compareAt' | 'stock',
    label: string,
    placeholder: string,
    type: string = 'text',
    step?: string,
  ) => (
    <fieldset className="box-fieldset">
      <label htmlFor={`product-${field}`}>
        {label}
        <span>*</span>:
      </label>
      <input
        id={`product-${field}`}
        type={type}
        step={step}
        className="form-contact style-1"
        placeholder={placeholder}
        value={form[field]}
        onChange={(event) => {
          if (field === 'slug') setSlugTouched(true);
          set(field, event.target.value);
        }}
        aria-invalid={Boolean(errors[field])}
        aria-describedby={errors[field] ? `product-${field}-error` : undefined}
      />
      {errors[field] && (
        <p className="bonsai-field-error" id={`product-${field}-error`}>
          {errors[field]}
        </p>
      )}
    </fieldset>
  );

  return (
    <Modal
      open={open}
      id="adminProductModal"
      titleId="adminProductModalTitle"
      onClose={onClose}
    >
      <div className="flat-account bg-surface bonsai-admin-form-modal">
        <h3 className="title text-center" id="adminProductModalTitle">
          {initial ? 'Editar producto' : 'Nuevo producto'}
        </h3>
        <form onSubmit={onSubmit} noValidate className="mt-20">
          {errors.form && (
            <p className="bonsai-field-error bonsai-form-error" role="alert">
              {errors.form}
            </p>
          )}

          {textField('name', 'Nombre', 'Ej.: Ficus Retusa')}
          {textField('slug', 'Slug', 'ej-ficus-retusa')}

          <fieldset className="box-fieldset">
            <label htmlFor="product-categoryId">
              Categoría<span>*</span>:
            </label>
            <select
              id="product-categoryId"
              className="form-contact style-1"
              value={form.categoryId}
              onChange={(event) => set('categoryId', event.target.value)}
              aria-invalid={Boolean(errors.categoryId)}
              aria-describedby={errors.categoryId ? 'product-categoryId-error' : undefined}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <p className="bonsai-field-error" id="product-categoryId-error">
                {errors.categoryId}
              </p>
            )}
          </fieldset>

          {textField('species', 'Especie', 'Ficus retusa')}
          {textField('price', 'Precio (USD)', 'Ej.: 185.00', 'number', '0.01')}
          {textField('compareAt', 'Precio comparado (USD, opcional)', 'Ej.: 219.00', 'number', '0.01')}
          {textField('stock', 'Stock', 'Ej.: 4', 'number', '1')}

          <fieldset className="box-fieldset">
            <label htmlFor="product-difficulty">Dificultad:</label>
            <select
              id="product-difficulty"
              className="form-contact style-1"
              value={form.difficulty}
              onChange={(event) => set('difficulty', event.target.value as Difficulty)}
            >
              <option value="principiante">Principiante</option>
              <option value="intermedio">Intermedio</option>
              <option value="avanzado">Avanzado</option>
            </select>
          </fieldset>

          <fieldset className="box-fieldset">
            <label htmlFor="product-ageYears">Edad (años):</label>
            <input
              id="product-ageYears"
              type="number"
              min="0"
              step="1"
              className="form-contact style-1"
              value={form.ageYears}
              onChange={(event) => set('ageYears', event.target.value)}
            />
          </fieldset>
          <fieldset className="box-fieldset">
            <label htmlFor="product-heightCm">Altura (cm):</label>
            <input
              id="product-heightCm"
              type="number"
              min="0"
              step="1"
              className="form-contact style-1"
              value={form.heightCm}
              onChange={(event) => set('heightCm', event.target.value)}
            />
          </fieldset>

          {textField('pot', 'Maceta', 'Cerámica artesanal negra')}

          <fieldset className="box-fieldset">
            <label htmlFor="product-description">Descripción:</label>
            <textarea
              id="product-description"
              className="form-contact style-1"
              rows={3}
              value={form.description}
              onChange={(event) => set('description', event.target.value)}
            />
          </fieldset>

          <fieldset className="box-fieldset">
            <label htmlFor="product-images">
              Imágenes (una URL por línea o separadas por coma)<span>*</span>:
            </label>
            <textarea
              id="product-images"
              className="form-contact style-1"
              rows={3}
              value={form.images}
              onChange={(event) => set('images', event.target.value)}
              aria-invalid={Boolean(errors.images)}
              aria-describedby={errors.images ? 'product-images-error' : undefined}
            />
            {errors.images && (
              <p className="bonsai-field-error" id="product-images-error">
                {errors.images}
              </p>
            )}
          </fieldset>

          <fieldset className="box-fieldset">
            <label htmlFor="product-badges">Etiquetas (opcionales, separadas por coma):</label>
            <input
              id="product-badges"
              type="text"
              className="form-contact style-1"
              placeholder="Destacado, Nuevo"
              value={form.badges}
              onChange={(event) => set('badges', event.target.value)}
            />
          </fieldset>

          <fieldset className="d-flex align-items-center gap-6">
            <input
              type="checkbox"
              className="tf-checkbox style-2"
              id="product-featured"
              checked={form.featured}
              onChange={(event) => set('featured', event.target.checked)}
            />
            <label htmlFor="product-featured" className="caption-1 text-variant-1">
              Producto destacado (aparece en la Home)
            </label>
          </fieldset>

          <div className="bonsai-admin-form-actions mt-20">
            <button type="submit" className="tf-btn primary" disabled={saving} aria-busy={saving}>
              {saving ? 'Guardando…' : 'Guardar producto'}
            </button>
            <button type="button" className="tf-btn secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
