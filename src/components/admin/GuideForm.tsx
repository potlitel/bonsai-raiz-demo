import { useEffect, useState, type FormEvent } from 'react';
import { commerceErrorMessage } from '../../state/commerceError';
import {
  SLUG_RE,
  articleStatusLabel,
  slugify,
  validateArticleFields,
} from '../../lib/editorial';
import { formatDate } from '../../lib/format';
import { validateImageRef } from '../../lib/media';
import type { Article, ArticleBlock } from '../../types';
import { Modal } from '../Modal';
import { GuidePreviewModal } from './GuidePreviewModal';
import { MediaPicker } from './MediaPicker';

export type GuideSaveMode = 'draft' | 'publish' | 'save';

interface GuideFormProps {
  open: boolean;
  initial: Article | null;
  categoryOptions: string[];
  onClose: () => void;
  onSave: (article: Article, mode: GuideSaveMode) => Promise<void>;
  onUnpublish: (article: Article) => Promise<void>;
  onDelete: (article: Article) => Promise<void>;
}

interface GuideFormState {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  author: string;
  readTime: string;
  image: string;
  featured: boolean;
  body: ArticleBlock[];
}

type GuideField =
  | 'title'
  | 'slug'
  | 'excerpt'
  | 'image'
  | 'category'
  | 'author'
  | 'readTime'
  | 'blocks';

type GuideErrors = Partial<Record<GuideField | 'form', string>>;

function toFormState(article: Article | null): GuideFormState {
  if (!article) {
    return {
      title: '',
      slug: '',
      excerpt: '',
      category: '',
      author: '',
      readTime: '',
      image: '',
      featured: false,
      body: [],
    };
  }
  return {
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    category: article.category,
    author: article.author,
    readTime: article.readTime ?? '',
    image: article.image,
    featured: article.featured === 1,
    body: article.body.map((block) =>
      block.type === 'list'
        ? { type: 'list', items: [...(block.items ?? [])] }
        : { type: block.type, text: block.text ?? '' },
    ),
  };
}

function blockTypeLabel(type: ArticleBlock['type']): string {
  if (type === 'heading') return 'Encabezado';
  if (type === 'list') return 'Lista';
  return 'Párrafo';
}

export function GuideForm({
  open,
  initial,
  categoryOptions,
  onClose,
  onSave,
  onUnpublish,
  onDelete,
}: GuideFormProps) {
  const [form, setForm] = useState<GuideFormState>(() => toFormState(initial));
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [errors, setErrors] = useState<GuideErrors>({});
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(toFormState(initial));
    setSlugTouched(Boolean(initial));
    setErrors({});
    setSaving(false);
    setPickerOpen(false);
    setPreviewArticle(null);
    setDeleteOpen(false);
    setDeleteBusy(false);
    setDeleteError(null);
  }, [open, initial]);

  const clearError = (field: keyof GuideErrors) => {
    setErrors((previous) => ({ ...previous, [field]: undefined, form: undefined }));
  };

  const setField = <K extends 'title' | 'slug' | 'excerpt' | 'category' | 'author' | 'readTime' | 'image'>(
    field: K,
    value: string,
  ) => {
    setForm((previous) => {
      const next = { ...previous, [field]: value };
      if (field === 'title' && !slugTouched) {
        next.slug = slugify(value);
      }
      return next;
    });
    clearError(field);
  };

  const updateBody = (updater: (blocks: ArticleBlock[]) => ArticleBlock[]) => {
    setForm((previous) => ({ ...previous, body: updater(previous.body) }));
    clearError('blocks');
  };

  const addBlock = (type: ArticleBlock['type']) => {
    updateBody((blocks) => [
      ...blocks,
      type === 'list' ? { type: 'list', items: [''] } : { type, text: '' },
    ]);
  };

  const removeBlock = (index: number) => {
    updateBody((blocks) => blocks.filter((_, blockIndex) => blockIndex !== index));
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    updateBody((blocks) => {
      if (target < 0 || target >= blocks.length) return blocks;
      const next = [...blocks];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateBlockText = (index: number, text: string) => {
    updateBody((blocks) =>
      blocks.map((block, blockIndex) =>
        blockIndex === index && block.type !== 'list' ? { ...block, text } : block,
      ),
    );
  };

  const updateListItem = (blockIndex: number, itemIndex: number, value: string) => {
    updateBody((blocks) =>
      blocks.map((block, index) => {
        if (index !== blockIndex || block.type !== 'list') return block;
        const items = [...(block.items ?? [])];
        items[itemIndex] = value;
        return { ...block, items };
      }),
    );
  };

  const addListItem = (blockIndex: number) => {
    updateBody((blocks) =>
      blocks.map((block, index) =>
        index === blockIndex && block.type === 'list'
          ? { ...block, items: [...(block.items ?? []), ''] }
          : block,
      ),
    );
  };

  const removeListItem = (blockIndex: number, itemIndex: number) => {
    updateBody((blocks) =>
      blocks.map((block, index) =>
        index === blockIndex && block.type === 'list'
          ? { ...block, items: (block.items ?? []).filter((_, i) => i !== itemIndex) }
          : block,
      ),
    );
  };

  const buildArticle = (): Article => {
    const now = new Date().toISOString();
    return {
      id: initial?.id ?? '',
      slug: form.slug.trim(),
      title: form.title.trim(),
      excerpt: form.excerpt.trim(),
      image: form.image.trim(),
      category: form.category.trim(),
      author: form.author.trim(),
      readTime: form.readTime.trim() || undefined,
      featured: form.featured ? 1 : 0,
      body: form.body.map((block) =>
        block.type === 'list'
          ? { type: 'list', items: [...(block.items ?? [])] }
          : { type: block.type, text: block.text ?? '' },
      ),
      status: initial?.status ?? 'borrador',
      createdAt: initial?.createdAt ?? now,
      updatedAt: initial?.updatedAt ?? now,
      publishedAt: initial?.publishedAt ?? null,
    };
  };

  const submitWithMode = async (mode: GuideSaveMode) => {
    if (saving) return;
    const requirePublishFields = mode !== 'draft';
    const article = buildArticle();
    const fieldErrors: GuideErrors = validateArticleFields(article, {
      requirePublishFields,
    });
    if (article.image.trim()) {
      const imageError = validateImageRef(article.image);
      if (imageError && !fieldErrors.image) fieldErrors.image = imageError;
    }
    if (
      article.slug &&
      !SLUG_RE.test(article.slug) &&
      !fieldErrors.slug
    ) {
      fieldErrors.slug =
        'El slug solo puede contener letras minúsculas, números y guiones.';
    }
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSaving(true);
    try {
      await onSave(article, mode);
      onClose();
    } catch (error) {
      const message = commerceErrorMessage(error, 'No se pudo guardar la guía.');
      if (/slug|en uso/i.test(message)) {
        setErrors({ slug: message });
      } else if (/bloque|ítem|lista|contenido/i.test(message)) {
        setErrors({ blocks: message });
      } else if (/título/i.test(message)) {
        setErrors({ title: message });
      } else if (/imagen/i.test(message)) {
        setErrors({ image: message });
      } else {
        setErrors({ form: message });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitWithMode(initial?.status === 'publicado' ? 'save' : 'draft');
  };

  const handleUnpublish = async () => {
    if (!initial || saving) return;
    setSaving(true);
    setErrors({});
    try {
      await onUnpublish(initial);
      onClose();
    } catch (error) {
      setErrors({ form: commerceErrorMessage(error, 'No se pudo despublicar la guía.') });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!initial || deleteBusy) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await onDelete(initial);
      setDeleteOpen(false);
      onClose();
    } catch (error) {
      setDeleteError(commerceErrorMessage(error, 'No se pudo eliminar la guía.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const isPublished = initial?.status === 'publicado';
  const statusLabel = articleStatusLabel(initial?.status ?? 'borrador');

  return (
    <>
      <Modal
        open={open}
        id="adminGuideModal"
        titleId="adminGuideModalTitle"
        onClose={() => {
          if (!saving) onClose();
        }}
        dialogClassName="bonsai-greenhouse-modal-dialog is-wide"
      >
        <div className="bonsai-greenhouse-modal-body bonsai-greenhouse-modal bonsai-greenhouse-guide-editor">
          <header className="bonsai-greenhouse-modal-head">
            <div>
              <p className="bonsai-greenhouse-card-eyebrow">
                {initial ? 'Guías · Editar' : 'Guías · Nueva'}
              </p>
              <h2 className="bonsai-greenhouse-modal-title" id="adminGuideModalTitle">
                {initial ? `Editar “${initial.title}”` : 'Nueva guía de cuidado'}
              </h2>
              <p className="bonsai-greenhouse-muted mt-6">
                {initial ? (
                  <>
                    Estado: <strong>{statusLabel}</strong> · Última actualización:{' '}
                    {formatDate(initial.updatedAt)}
                    {initial.publishedAt
                      ? ` · Publicada: ${formatDate(initial.publishedAt)}`
                      : ''}
                  </>
                ) : (
                  'Las guías nuevas nacen como borrador. Podrás publicarla cuando completes todos los campos obligatorios.'
                )}
              </p>
            </div>
            <button
              type="button"
              className="bonsai-greenhouse-modal-close"
              onClick={onClose}
              aria-label="Cerrar editor de guía"
              disabled={saving}
            >
              <span className="icon icon-close2" aria-hidden="true" />
            </button>
          </header>

          <form onSubmit={handleSubmit} noValidate className="bonsai-greenhouse-form">
            {errors.form && (
              <p
                className="bonsai-greenhouse-field-error bonsai-greenhouse-form-error"
                role="alert"
              >
                {errors.form}
              </p>
            )}

            <div className="bonsai-greenhouse-form-grid">
              <div className="bonsai-greenhouse-field">
                <label htmlFor="guide-title">Título *</label>
                <input
                  id="guide-title"
                  type="text"
                  className="bonsai-greenhouse-input"
                  placeholder="Ej.: Cómo trasplantar tu bonsái"
                  value={form.title}
                  onChange={(event) => setField('title', event.target.value)}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? 'guide-title-error' : undefined}
                  autoComplete="off"
                  data-autofocus
                />
                {errors.title && (
                  <p className="bonsai-greenhouse-field-error" id="guide-title-error">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="bonsai-greenhouse-field">
                <label htmlFor="guide-slug">Slug *</label>
                <input
                  id="guide-slug"
                  type="text"
                  className="bonsai-greenhouse-input"
                  placeholder="ej-como-trasplantar-tu-bonsai"
                  value={form.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setField('slug', event.target.value);
                  }}
                  aria-invalid={Boolean(errors.slug)}
                  aria-describedby={errors.slug ? 'guide-slug-error' : 'guide-slug-help'}
                  autoComplete="off"
                  spellCheck={false}
                />
                {errors.slug ? (
                  <p className="bonsai-greenhouse-field-error" id="guide-slug-error">
                    {errors.slug}
                  </p>
                ) : (
                  <p className="bonsai-greenhouse-field-hint" id="guide-slug-help">
                    Solo minúsculas, números y guiones. Debe ser único en /guias/:slug.
                  </p>
                )}
              </div>

              <div className="bonsai-greenhouse-field is-full">
                <label htmlFor="guide-excerpt">Extracto *</label>
                <textarea
                  id="guide-excerpt"
                  className="bonsai-greenhouse-textarea"
                  rows={3}
                  placeholder="Resumen breve que se muestra en el listado y la Home."
                  value={form.excerpt}
                  onChange={(event) => setField('excerpt', event.target.value)}
                  aria-invalid={Boolean(errors.excerpt)}
                  aria-describedby={errors.excerpt ? 'guide-excerpt-error' : undefined}
                />
                {errors.excerpt && (
                  <p className="bonsai-greenhouse-field-error" id="guide-excerpt-error">
                    {errors.excerpt}
                  </p>
                )}
              </div>

              <div className="bonsai-greenhouse-field">
                <label htmlFor="guide-category">Categoría *</label>
                <input
                  id="guide-category"
                  type="text"
                  className="bonsai-greenhouse-input"
                  placeholder="Ej.: Cuidados básicos"
                  list="guide-category-options"
                  value={form.category}
                  onChange={(event) => setField('category', event.target.value)}
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={errors.category ? 'guide-category-error' : undefined}
                  autoComplete="off"
                />
                <datalist id="guide-category-options">
                  {categoryOptions.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
                {errors.category && (
                  <p className="bonsai-greenhouse-field-error" id="guide-category-error">
                    {errors.category}
                  </p>
                )}
              </div>

              <div className="bonsai-greenhouse-field">
                <label htmlFor="guide-author">Autor *</label>
                <input
                  id="guide-author"
                  type="text"
                  className="bonsai-greenhouse-input"
                  placeholder="Nombre del autor o autora"
                  value={form.author}
                  onChange={(event) => setField('author', event.target.value)}
                  aria-invalid={Boolean(errors.author)}
                  aria-describedby={errors.author ? 'guide-author-error' : undefined}
                  autoComplete="off"
                />
                {errors.author && (
                  <p className="bonsai-greenhouse-field-error" id="guide-author-error">
                    {errors.author}
                  </p>
                )}
              </div>

              <div className="bonsai-greenhouse-field">
                <label htmlFor="guide-readTime">Tiempo de lectura *</label>
                <input
                  id="guide-readTime"
                  type="text"
                  className="bonsai-greenhouse-input"
                  placeholder="Ej.: 6 min"
                  value={form.readTime}
                  onChange={(event) => setField('readTime', event.target.value)}
                  aria-invalid={Boolean(errors.readTime)}
                  aria-describedby={errors.readTime ? 'guide-readTime-error' : undefined}
                  autoComplete="off"
                />
                {errors.readTime && (
                  <p className="bonsai-greenhouse-field-error" id="guide-readTime-error">
                    {errors.readTime}
                  </p>
                )}
              </div>

              <div className="bonsai-greenhouse-field">
                <label className="bonsai-greenhouse-checkbox-row" htmlFor="guide-featured">
                  <input
                    id="guide-featured"
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => {
                      setForm((previous) => ({ ...previous, featured: event.target.checked }));
                      clearError('form');
                    }}
                  />
                  <span>Marcar como destacada</span>
                </label>
                <p className="bonsai-greenhouse-field-hint">
                  Las destacadas aparecen primero en /guias, Home y /cuenta.
                </p>
              </div>

              <div className="bonsai-greenhouse-field is-full">
                <span className="bonsai-greenhouse-label">Imagen *</span>
                {form.image.trim() && !validateImageRef(form.image) ? (
                  <div className="bonsai-greenhouse-category-image-preview">
                    <img
                      src={form.image}
                      alt="Vista previa de la imagen de la guía"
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
                          onClick={() => setField('image', '')}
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

            <section
              className="bonsai-greenhouse-guide-blocks"
              aria-labelledby="guide-blocks-title"
            >
              <div className="bonsai-greenhouse-guide-blocks-head">
                <div>
                  <h3 className="bonsai-greenhouse-guide-section-title" id="guide-blocks-title">
                    Bloques de contenido *
                  </h3>
                  <p className="bonsai-greenhouse-field-hint">
                    Se muestran en este orden y el texto se renderiza literal, sin interpretar HTML.
                  </p>
                </div>
                <div className="bonsai-greenhouse-guide-add-blocks">
                  <button
                    type="button"
                    className="tf-btn secondary bonsai-greenhouse-link-btn"
                    onClick={() => addBlock('paragraph')}
                  >
                    + Párrafo
                  </button>
                  <button
                    type="button"
                    className="tf-btn secondary bonsai-greenhouse-link-btn"
                    onClick={() => addBlock('heading')}
                  >
                    + Encabezado
                  </button>
                  <button
                    type="button"
                    className="tf-btn secondary bonsai-greenhouse-link-btn"
                    onClick={() => addBlock('list')}
                  >
                    + Lista
                  </button>
                </div>
              </div>

              {errors.blocks && (
                <p
                  className="bonsai-greenhouse-field-error"
                  id="guide-blocks-error"
                  role="alert"
                >
                  {errors.blocks}
                </p>
              )}

              {form.body.length === 0 ? (
                <div className="bonsai-greenhouse-gallery-empty">
                  <span>
                    Todavía no hay bloques. Agregá un párrafo, un encabezado o una lista.
                  </span>
                </div>
              ) : (
                <ol className="bonsai-greenhouse-guide-block-list">
                  {form.body.map((block, index) => (
                    <li key={index} className="bonsai-greenhouse-guide-block">
                      <div className="bonsai-greenhouse-guide-block-head">
                        <span className="bonsai-greenhouse-guide-block-label">
                          Bloque {index + 1} · {blockTypeLabel(block.type)}
                        </span>
                        <div className="bonsai-greenhouse-row-actions">
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn"
                            onClick={() => moveBlock(index, -1)}
                            disabled={index === 0}
                            aria-label={`Subir bloque ${index + 1}`}
                          >
                            Subir
                          </button>
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn"
                            onClick={() => moveBlock(index, 1)}
                            disabled={index === form.body.length - 1}
                            aria-label={`Bajar bloque ${index + 1}`}
                          >
                            Bajar
                          </button>
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn is-danger"
                            onClick={() => removeBlock(index)}
                            aria-label={`Quitar bloque ${index + 1}`}
                          >
                            Quitar
                          </button>
                        </div>
                      </div>

                      {block.type === 'list' ? (
                        <div className="bonsai-greenhouse-guide-list-items">
                          {(block.items ?? []).map((item, itemIndex) => (
                            <div
                              key={itemIndex}
                              className="bonsai-greenhouse-guide-list-item"
                            >
                              <label
                                htmlFor={`guide-block-${index}-item-${itemIndex}`}
                                className="bonsai-greenhouse-visually-hidden"
                              >
                                Ítem {itemIndex + 1} de la lista del bloque {index + 1}
                              </label>
                              <input
                                id={`guide-block-${index}-item-${itemIndex}`}
                                type="text"
                                className="bonsai-greenhouse-input"
                                placeholder={`Ítem ${itemIndex + 1}`}
                                value={item}
                                onChange={(event) =>
                                  updateListItem(index, itemIndex, event.target.value)
                                }
                              />
                              <button
                                type="button"
                                className="bonsai-greenhouse-row-btn is-danger"
                                onClick={() => removeListItem(index, itemIndex)}
                                aria-label={`Quitar ítem ${itemIndex + 1} del bloque ${index + 1}`}
                              >
                                Quitar
                              </button>
                            </div>
                          ))}
                          {(block.items ?? []).length === 0 && (
                            <p className="bonsai-greenhouse-field-hint">
                              La lista no tiene ítems. Agregá al menos uno para publicar.
                            </p>
                          )}
                          <button
                            type="button"
                            className="tf-btn secondary bonsai-greenhouse-link-btn"
                            onClick={() => addListItem(index)}
                          >
                            Agregar ítem
                          </button>
                        </div>
                      ) : block.type === 'heading' ? (
                        <>
                          <label
                            htmlFor={`guide-block-${index}-text`}
                            className="bonsai-greenhouse-visually-hidden"
                          >
                            Texto del encabezado del bloque {index + 1}
                          </label>
                          <input
                            id={`guide-block-${index}-text`}
                            type="text"
                            className="bonsai-greenhouse-input"
                            placeholder="Título de la sección"
                            value={block.text ?? ''}
                            onChange={(event) => updateBlockText(index, event.target.value)}
                          />
                        </>
                      ) : (
                        <>
                          <label
                            htmlFor={`guide-block-${index}-text`}
                            className="bonsai-greenhouse-visually-hidden"
                          >
                            Texto del párrafo del bloque {index + 1}
                          </label>
                          <textarea
                            id={`guide-block-${index}-text`}
                            className="bonsai-greenhouse-textarea"
                            rows={3}
                            placeholder="Escribe el párrafo…"
                            value={block.text ?? ''}
                            onChange={(event) => updateBlockText(index, event.target.value)}
                          />
                        </>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <div className="bonsai-greenhouse-form-actions bonsai-greenhouse-modal-actions bonsai-greenhouse-guide-actions">
              {isPublished ? (
                <>
                  <button
                    type="submit"
                    className="tf-btn primary"
                    disabled={saving}
                    aria-busy={saving}
                  >
                    {saving ? 'Guardando…' : 'Guardar cambios'}
                  </button>
                  <button
                    type="button"
                    className="tf-btn secondary"
                    onClick={() => void handleUnpublish()}
                    disabled={saving}
                  >
                    Despublicar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="submit"
                    className="tf-btn primary"
                    disabled={saving}
                    aria-busy={saving}
                  >
                    {saving ? 'Guardando…' : 'Guardar borrador'}
                  </button>
                  <button
                    type="button"
                    className="tf-btn primary"
                    onClick={() => void submitWithMode('publish')}
                    disabled={saving}
                  >
                    {saving ? 'Publicando…' : 'Publicar guía'}
                  </button>
                </>
              )}
              <button
                type="button"
                className="tf-btn secondary"
                onClick={() => setPreviewArticle(buildArticle())}
                disabled={saving}
              >
                Vista previa
              </button>
              <button
                type="button"
                className="tf-btn secondary"
                onClick={onClose}
                disabled={saving}
              >
                Cancelar
              </button>
              {initial && (
                <button
                  type="button"
                  className="tf-btn bonsai-greenhouse-danger-btn"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteOpen(true);
                  }}
                  disabled={saving}
                >
                  Eliminar guía
                </button>
              )}
            </div>
          </form>

          <MediaPicker
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            mode="single"
            value={form.image ? [form.image] : []}
            onConfirm={(refs) => {
              setField('image', refs[0] ?? '');
              setErrors((previous) => ({ ...previous, image: undefined }));
            }}
            title="Imagen de la guía"
            id="guideMediaPicker"
          />
        </div>
      </Modal>

      <GuidePreviewModal
        article={previewArticle}
        onClose={() => setPreviewArticle(null)}
        unsaved
        id="adminGuideEditorPreviewModal"
      />

      <Modal
        open={deleteOpen}
        id="adminDeleteGuideEditorModal"
        titleId="adminDeleteGuideEditorModalTitle"
        onClose={() => {
          if (!deleteBusy) {
            setDeleteOpen(false);
            setDeleteError(null);
          }
        }}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        {initial && (
          <div className="bonsai-greenhouse-confirm">
            <h3
              className="bonsai-greenhouse-modal-title"
              id="adminDeleteGuideEditorModalTitle"
            >
              Eliminar “{initial.title}”
            </h3>
            {deleteError && (
              <p
                className="bonsai-greenhouse-field-error bonsai-greenhouse-form-error mt-12"
                role="alert"
              >
                {deleteError}
              </p>
            )}
            <p className="mt-12">
              Esta acción es irreversible y la guía desaparecerá de la lista administrativa,
              /guias, /guias/:slug, Home y /cuenta. El resto de las guías y el contenido del
              sitio no se modifican.
            </p>
            <div className="bonsai-greenhouse-form-actions mt-20">
              <button
                type="button"
                className="tf-btn primary bonsai-greenhouse-danger-btn"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
              >
                {deleteBusy ? 'Eliminando…' : 'Eliminar guía'}
              </button>
              <button
                type="button"
                className="tf-btn secondary"
                onClick={() => {
                  setDeleteOpen(false);
                  setDeleteError(null);
                }}
                disabled={deleteBusy}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
