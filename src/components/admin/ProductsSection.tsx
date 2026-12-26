import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { adminRepository } from '../../db/adminRepository';
import { commerceErrorMessage } from '../../state/commerceError';
import { useStore } from '../../state/StoreContext';
import { useToast } from '../../state/ToastContext';
import { formatUsd } from '../../lib/format';
import { productStatusLabel } from '../../lib/editorial';
import { productImage } from '../../lib/product';
import type { Category, Product, ProductStatus } from '../../types';
import { Modal } from '../Modal';
import { ProductForm } from '../ProductForm';
import { ProductPreviewModal } from './ProductPreviewModal';

interface ProductsSectionProps {
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  openCreate?: boolean;
  onActionHandled?: () => void;
}

type StockFilter = 'todos' | 'bajo' | 'agotado';

const STATUS_TRANSITIONS: Record<
  ProductStatus,
  { next: ProductStatus; label: string; tone?: 'primary' | 'safe' }[]
> = {
  borrador: [
    { next: 'publicado', label: 'Publicar', tone: 'primary' },
    { next: 'archivado', label: 'Archivar', tone: 'safe' },
  ],
  publicado: [
    { next: 'borrador', label: 'Pasar a borrador' },
    { next: 'archivado', label: 'Archivar', tone: 'safe' },
  ],
  archivado: [
    { next: 'publicado', label: 'Publicar', tone: 'primary' },
    { next: 'borrador', label: 'Pasar a borrador' },
  ],
};

function statusPillClass(status: ProductStatus): string {
  if (status === 'publicado') return 'is-success';
  if (status === 'borrador') return 'is-warning';
  return 'is-neutral';
}

function statusTransitionMessage(product: Product, next: ProductStatus): string {
  if (next === 'publicado') return `“${product.name}” ya está publicado en la tienda.`;
  if (next === 'borrador') {
    return `“${product.name}” pasó a borrador y dejó de ser visible en la tienda.`;
  }
  return `“${product.name}” fue archivado y ya no es visible en la tienda.`;
}

function StockEditor({
  product,
  onSave,
}: {
  product: Product;
  onSave: (product: Product, stock: number) => Promise<void>;
}) {
  const [draft, setDraft] = useState(String(product.stock));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(String(product.stock));
  }, [product.stock]);

  const commit = async () => {
    if (saving) return;
    const trimmed = draft.trim();
    if (!/^\d+$/.test(trimmed)) {
      setError('Escribe un stock entero mayor o igual a 0.');
      setDraft(String(product.stock));
      return;
    }
    const value = Number(trimmed);
    if (!Number.isSafeInteger(value)) {
      setError('Escribe un stock entero mayor o igual a 0.');
      setDraft(String(product.stock));
      return;
    }
    if (value === product.stock) {
      setError(null);
      setDraft(String(product.stock));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(product, value);
      setDraft(String(value));
    } catch (saveError) {
      setError(commerceErrorMessage(saveError, 'No se pudo actualizar el stock.'));
      setDraft(String(product.stock));
    } finally {
      setSaving(false);
    }
  };

  const inputId = `product-stock-${product.id}`;
  const errorId = `${inputId}-error`;
  return (
    <div className="bonsai-greenhouse-stock-editor">
      <div className="bonsai-greenhouse-stock-control">
        <label htmlFor={inputId} className="bonsai-greenhouse-visually-hidden">
          Stock de {product.name}
        </label>
        <input
          id={inputId}
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          className="bonsai-greenhouse-input bonsai-greenhouse-stock-input"
          value={draft}
          disabled={saving}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              void commit();
            }
            if (event.key === 'Escape') {
              setDraft(String(product.stock));
              setError(null);
            }
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        <button
          type="button"
          className="bonsai-greenhouse-stock-save"
          onClick={() => void commit()}
          disabled={saving}
          aria-label={`Guardar stock de ${product.name}`}
          title="Guardar stock"
        >
          {saving ? (
            <span className="bonsai-greenhouse-spinner is-small" aria-hidden="true" />
          ) : (
            <span className="icon icon-tick" aria-hidden="true" />
          )}
        </button>
      </div>
      {error && (
        <p id={errorId} className="bonsai-greenhouse-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function ProductsSection({
  products,
  categories,
  onRefresh,
  openCreate = false,
  onActionHandled,
}: ProductsSectionProps) {
  const { db } = useStore();
  const { toast } = useToast();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | ProductStatus>('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [stockFilter, setStockFilter] = useState<StockFilter>('todos');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [rowBusy, setRowBusy] = useState<{ id: string; action: string } | null>(null);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  useEffect(() => {
    if (!openCreate) return;
    setEditingProduct(null);
    setEditorOpen(true);
  }, [openCreate]);

  const filteredProducts = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('es');
    return products.filter((product) => {
      if (statusFilter !== 'todos' && product.status !== statusFilter) return false;
      if (categoryFilter !== 'todas' && product.categoryId !== categoryFilter) return false;
      if (stockFilter === 'agotado' && product.stock !== 0) return false;
      if (stockFilter === 'bajo' && !(product.stock > 0 && product.stock <= 2)) return false;
      if (
        needle &&
        ![product.name, product.slug, product.species].some((value) =>
          value.toLocaleLowerCase('es').includes(needle),
        )
      ) {
        return false;
      }
      return true;
    });
  }, [products, query, statusFilter, categoryFilter, stockFilter]);

  const hasActiveFilters =
    query.trim() !== '' ||
    statusFilter !== 'todos' ||
    categoryFilter !== 'todas' ||
    stockFilter !== 'todos';

  const clearFilters = useCallback(() => {
    setQuery('');
    setStatusFilter('todos');
    setCategoryFilter('todas');
    setStockFilter('todos');
  }, []);

  const openCreateEditor = () => {
    setEditingProduct(null);
    setEditorOpen(true);
  };

  const handleEditorClose = useCallback(() => {
    setEditorOpen(false);
    setEditingProduct(null);
    onActionHandled?.();
  }, [onActionHandled]);

  const handleSaveProduct = useCallback(
    async (product: Product) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      const isNew = !product.id;
      await adminRepository.saveProduct(db, product);
      await onRefresh();
      toast.success(isNew ? 'Producto creado como borrador.' : 'Producto guardado.');
    },
    [db, onRefresh, toast],
  );

  const handleTransition = async (product: Product, nextStatus: ProductStatus) => {
    if (!db) {
      toast.error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    setRowBusy({ id: product.id, action: `status:${nextStatus}` });
    try {
      await adminRepository.transitionProductStatus(db, product.id, nextStatus);
      await onRefresh();
      toast.success(statusTransitionMessage(product, nextStatus));
    } catch (error) {
      toast.error(
        commerceErrorMessage(error, 'No se pudo cambiar el estado del producto.'),
      );
    } finally {
      setRowBusy(null);
    }
  };

  const handleDuplicate = async (product: Product) => {
    if (!db) {
      toast.error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    setRowBusy({ id: product.id, action: 'duplicate' });
    try {
      const copy = await adminRepository.duplicateProduct(db, product.id);
      await onRefresh();
      toast.success(`Copia creada como borrador: ${copy.name}.`);
      setEditingProduct(copy);
      setEditorOpen(true);
    } catch (error) {
      toast.error(commerceErrorMessage(error, 'No se pudo duplicar el producto.'));
    } finally {
      setRowBusy(null);
    }
  };

  const handleSaveStock = useCallback(
    async (product: Product, stock: number) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      await adminRepository.setProductStock(db, product.id, stock);
      await onRefresh();
      toast.success(
        stock === 0
          ? `“${product.name}” quedó con stock 0 y aparece como agotado.`
          : `Stock de “${product.name}” actualizado a ${stock}.`,
      );
    },
    [db, onRefresh, toast],
  );

  const closeDeleteModal = () => {
    if (deleteBusy) return;
    setDeleteTarget(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!db || !deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await adminRepository.deleteProduct(db, deleteTarget.id);
      await onRefresh();
      toast.success(`“${deleteTarget.name}” fue eliminado del catálogo.`);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(commerceErrorMessage(error, 'No se pudo eliminar el producto.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  const archiveInstead = async () => {
    if (!db || !deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await adminRepository.transitionProductStatus(db, deleteTarget.id, 'archivado');
      await onRefresh();
      toast.success(
        `“${deleteTarget.name}” fue archivado como alternativa segura a eliminarlo.`,
      );
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        commerceErrorMessage(error, 'No se pudo archivar el producto.'),
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-products-title">
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Catálogo</p>
          <h2 id="greenhouse-products-title" className="bonsai-greenhouse-section-title">
            Productos ({products.length})
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Todos los productos del catálogo, en cualquier estado editorial. Publicá, archivá,
            duplicá o ajustá el stock sin salir de la tabla.
          </p>
        </div>
        <button type="button" className="tf-btn primary" onClick={openCreateEditor}>
          <span className="icon icon-plus" aria-hidden="true" />
          Nuevo producto
        </button>
      </div>

      <div className="bonsai-greenhouse-filters" role="search" aria-label="Filtrar productos">
        <div className="bonsai-greenhouse-field bonsai-greenhouse-filter-grow">
          <label htmlFor="products-search" className="bonsai-greenhouse-label">
            Buscar por nombre, slug o especie
          </label>
          <input
            id="products-search"
            type="search"
            className="bonsai-greenhouse-input"
            placeholder="Ej.: ficus, arce-shohin, retusa…"
            value={query}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="bonsai-greenhouse-field">
          <label htmlFor="products-status" className="bonsai-greenhouse-label">
            Estado
          </label>
          <select
            id="products-status"
            className="bonsai-greenhouse-select"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as 'todos' | ProductStatus)
            }
          >
            <option value="todos">Todos los estados</option>
            <option value="borrador">Borrador</option>
            <option value="publicado">Publicado</option>
            <option value="archivado">Archivado</option>
          </select>
        </div>
        <div className="bonsai-greenhouse-field">
          <label htmlFor="products-category" className="bonsai-greenhouse-label">
            Categoría
          </label>
          <select
            id="products-category"
            className="bonsai-greenhouse-select"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="todas">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="bonsai-greenhouse-field">
          <label htmlFor="products-stock" className="bonsai-greenhouse-label">
            Stock
          </label>
          <select
            id="products-stock"
            className="bonsai-greenhouse-select"
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value as StockFilter)}
          >
            <option value="todos">Todo el stock</option>
            <option value="bajo">Stock bajo (1–2)</option>
            <option value="agotado">Agotado (0)</option>
          </select>
        </div>
        {filteredProducts.length > 0 && (
          <button
            type="button"
            className="tf-btn secondary bonsai-greenhouse-filter-clear"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <div className="bonsai-greenhouse-results-row">
        <p className="bonsai-greenhouse-results-count" role="status" aria-live="polite">
          Mostrando {filteredProducts.length} de {products.length} productos
        </p>
      </div>

      {products.length === 0 ? (
        <div className="bonsai-greenhouse-empty" role="status">
          <span className="icon icon-farm" aria-hidden="true" />
          <p className="fw-5">Todavía no hay productos en el catálogo.</p>
          <p className="bonsai-greenhouse-muted mt-8">
            Creá el primer producto: se guardará como borrador hasta que lo publiques.
          </p>
          <button
            type="button"
            className="tf-btn primary bonsai-greenhouse-link-btn mt-12"
            onClick={openCreateEditor}
          >
            Crear primer producto
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bonsai-greenhouse-empty" role="status">
          <span className="icon icon-search" aria-hidden="true" />
          <p className="fw-5">No hay productos que coincidan con la búsqueda y los filtros.</p>
          <p className="bonsai-greenhouse-muted mt-8">
            Probá con otro término o limpiá los filtros para volver a ver todos los productos.
          </p>
          <button
            type="button"
            className="tf-btn secondary bonsai-greenhouse-link-btn mt-12"
            onClick={clearFilters}
          >
            Limpiar filtros
          </button>
        </div>
      ) : (
        <div className="bonsai-greenhouse-table-wrap">
          <table className="bonsai-greenhouse-table bonsai-greenhouse-products-table">
            <thead>
              <tr>
                <th scope="col">Producto</th>
                <th scope="col">Categoría</th>
                <th scope="col">Precio</th>
                <th scope="col">Stock</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const busy = rowBusy?.id === product.id;
                const category = categoryById.get(product.categoryId);
                return (
                  <tr key={product.id}>
                    <td>
                      <div className="bonsai-greenhouse-product-cell">
                        <img
                          src={productImage(product)}
                          alt=""
                          width={46}
                          height={46}
                          loading="lazy"
                          className="bonsai-greenhouse-thumb"
                        />
                        <div>
                          <span className="bonsai-greenhouse-cell-title">{product.name}</span>
                          <span className="bonsai-greenhouse-cell-sub">
                            {product.slug}
                            {product.species ? ` · ${product.species}` : ''}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{category?.name ?? 'Sin categoría'}</td>
                    <td>
                      <span className="bonsai-greenhouse-cell-title">
                        {formatUsd(product.priceCents)}
                      </span>
                      {typeof product.compareAtCents === 'number' &&
                        product.compareAtCents > product.priceCents && (
                          <span className="bonsai-greenhouse-cell-sub">
                            Antes {formatUsd(product.compareAtCents)}
                          </span>
                        )}
                    </td>
                    <td>
                      <StockEditor product={product} onSave={handleSaveStock} />
                    </td>
                    <td>
                      <span
                        className={`bonsai-greenhouse-pill ${statusPillClass(product.status)}`}
                      >
                        {productStatusLabel(product.status)}
                      </span>
                    </td>
                    <td>
                      <div
                        className="bonsai-greenhouse-row-actions"
                        aria-label={`Acciones de ${product.name}`}
                      >
                        {STATUS_TRANSITIONS[product.status].map((transition) => (
                          <button
                            key={transition.next}
                            type="button"
                            className={`bonsai-greenhouse-row-btn${
                              transition.tone === 'primary'
                                ? ' is-primary'
                                : transition.tone === 'safe'
                                  ? ' is-safe'
                                  : ''
                            }`}
                            onClick={() => void handleTransition(product, transition.next)}
                            disabled={busy}
                          >
                            {transition.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn"
                          onClick={() => {
                            setEditingProduct(product);
                            setEditorOpen(true);
                          }}
                          disabled={busy}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn"
                          onClick={() => setPreviewProduct(product)}
                          disabled={busy}
                        >
                          Vista previa
                        </button>
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn"
                          onClick={() => void handleDuplicate(product)}
                          disabled={busy}
                        >
                          Duplicar
                        </button>
                        {product.status === 'publicado' && (
                          <Link
                            to={`/producto/${product.slug}`}
                            className="bonsai-greenhouse-row-btn is-link"
                          >
                            Ver en tienda
                          </Link>
                        )}
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn is-danger"
                          onClick={() => {
                            setDeleteTarget(product);
                            setDeleteError(null);
                          }}
                          disabled={busy}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProductForm
        open={editorOpen}
        initial={editingProduct}
        categories={categories}
        onClose={handleEditorClose}
        onSave={handleSaveProduct}
      />

      <ProductPreviewModal
        product={previewProduct}
        categoryName={
          previewProduct ? (categoryById.get(previewProduct.categoryId)?.name ?? '') : ''
        }
        onClose={() => setPreviewProduct(null)}
      />

      <Modal
        open={deleteTarget !== null}
        id="adminDeleteProductModal"
        titleId="adminDeleteProductModalTitle"
        onClose={closeDeleteModal}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        {deleteTarget && (
          <div className="bonsai-greenhouse-confirm">
            <h3 className="bonsai-greenhouse-modal-title" id="adminDeleteProductModalTitle">
              Eliminar “{deleteTarget.name}”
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
              Eliminar un producto es una acción <strong>irreversible</strong>. Se borrará de la
              tabla y de la tienda, y se limpiarán sus referencias en carrito y favoritos. Los
              pedidos existentes conservarán su snapshot original sin cambios.
            </p>

            {deleteTarget.status !== 'archivado' ? (
              <div className="bonsai-greenhouse-safe-alt mt-16">
                <p className="bonsai-greenhouse-safe-alt-title">
                  Alternativa segura recomendada: archivar
                </p>
                <p className="bonsai-greenhouse-muted">
                  Archivar lo oculta de la tienda pública sin borrar el registro ni tocar los
                  pedidos. Podés recuperarlo más adelante desde esta misma tabla.
                </p>
                <button
                  type="button"
                  className="tf-btn secondary mt-12"
                  onClick={() => void archiveInstead()}
                  disabled={deleteBusy}
                >
                  Archivar en lugar de eliminar
                </button>
              </div>
            ) : (
              <p className="bonsai-greenhouse-inline-notice mt-16">
                El producto ya está archivado. Si solo querías ocultarlo, no hace falta
                eliminarlo; si realmente querés borrarlo, confirmá abajo.
              </p>
            )}

            <div className="bonsai-greenhouse-form-actions mt-20">
              <button
                type="button"
                className="tf-btn bonsai-greenhouse-danger-btn"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
                aria-busy={deleteBusy}
              >
                {deleteBusy ? 'Eliminando…' : 'Eliminar definitivamente'}
              </button>
              <button
                type="button"
                className="tf-btn secondary"
                onClick={closeDeleteModal}
                disabled={deleteBusy}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
