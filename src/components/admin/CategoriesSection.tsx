import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminRepository } from '../../db/adminRepository';
import { commerceErrorMessage } from '../../state/commerceError';
import { useStore } from '../../state/StoreContext';
import { useToast } from '../../state/ToastContext';
import type { Category, Product } from '../../types';
import { Modal } from '../Modal';
import { CategoryForm } from './CategoryForm';

interface CategoriesSectionProps {
  categories: Category[];
  products: Product[];
  onRefresh: () => Promise<void>;
  openCreate?: boolean;
  onActionHandled?: () => void;
}

export function CategoriesSection({
  categories,
  products,
  onRefresh,
  openCreate = false,
  onActionHandled,
}: CategoriesSectionProps) {
  const { db } = useStore();
  const { toast } = useToast();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reorderBusyId, setReorderBusyId] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () =>
      [...categories].sort(
        (a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'),
      ),
    [categories],
  );

  const productCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const product of products) {
      counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [products]);

  const nextOrder = useMemo(
    () => categories.reduce((max, category) => Math.max(max, category.order), -1) + 1,
    [categories],
  );

  useEffect(() => {
    if (!openCreate) return;
    setEditingCategory(null);
    setEditorOpen(true);
  }, [openCreate]);

  const openCreateEditor = () => {
    setEditingCategory(null);
    setEditorOpen(true);
  };

  const handleFormClose = useCallback(() => {
    setEditorOpen(false);
    setEditingCategory(null);
    onActionHandled?.();
  }, [onActionHandled]);

  const handleSaveCategory = useCallback(
    async (category: Category) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      const isNew = !category.id;
      await adminRepository.saveCategory(db, category);
      await onRefresh();
      toast.success(isNew ? 'Categoría creada.' : 'Categoría actualizada.');
    },
    [db, onRefresh, toast],
  );

  const handleMoveCategory = async (categoryId: string, direction: -1 | 1) => {
    if (!db) {
      toast.error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    const index = sortedCategories.findIndex((category) => category.id === categoryId);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= sortedCategories.length) return;
    const orderedIds = sortedCategories.map((category) => category.id);
    [orderedIds[index], orderedIds[targetIndex]] = [
      orderedIds[targetIndex],
      orderedIds[index],
    ];
    setReorderBusyId(categoryId);
    try {
      await adminRepository.reorderCategories(db, orderedIds);
      await onRefresh();
      toast.success('Orden de categorías actualizado.');
    } catch (error) {
      toast.error(
        commerceErrorMessage(error, 'No se pudo actualizar el orden de las categorías.'),
      );
    } finally {
      setReorderBusyId(null);
    }
  };

  const dependentCount = deleteTarget ? (productCounts.get(deleteTarget.id) ?? 0) : 0;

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
      await adminRepository.deleteCategory(db, deleteTarget.id);
      await onRefresh();
      toast.success(`“${deleteTarget.name}” fue eliminada de las categorías.`);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(
        commerceErrorMessage(error, 'No se pudo eliminar la categoría.'),
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <section
      className="bonsai-greenhouse-section"
      aria-labelledby="greenhouse-categories-title"
    >
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Catálogo</p>
          <h2 id="greenhouse-categories-title" className="bonsai-greenhouse-section-title">
            Categorías ({sortedCategories.length})
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Organizá las categorías por nombre, slug, descripción, imagen y orden. Una categoría
            con productos asignados, en cualquier estado, no puede eliminarse hasta reasignarlos.
          </p>
        </div>
        <button type="button" className="tf-btn primary" onClick={openCreateEditor}>
          <span className="icon icon-plus" aria-hidden="true" />
          Nueva categoría
        </button>
      </div>

      {sortedCategories.length === 0 ? (
        <div className="bonsai-greenhouse-empty" role="status">
          <span className="icon icon-categories" aria-hidden="true" />
          <p className="fw-5">Todavía no hay categorías.</p>
          <p className="bonsai-greenhouse-muted mt-8">
            Creá la primera categoría para clasificar los productos del catálogo.
          </p>
          <button
            type="button"
            className="tf-btn primary bonsai-greenhouse-link-btn mt-12"
            onClick={openCreateEditor}
          >
            Crear primera categoría
          </button>
        </div>
      ) : (
        <div className="bonsai-greenhouse-table-wrap">
          <table className="bonsai-greenhouse-table bonsai-greenhouse-categories-table">
            <thead>
              <tr>
                <th scope="col">Orden</th>
                <th scope="col">Categoría</th>
                <th scope="col">Descripción</th>
                <th scope="col">Productos</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sortedCategories.map((category, index) => {
                const count = productCounts.get(category.id) ?? 0;
                const reordering = reorderBusyId === category.id;
                return (
                  <tr key={category.id}>
                    <td>
                      <div className="bonsai-greenhouse-order-cell">
                        <span className="bonsai-greenhouse-order-value">
                          #{category.order}
                        </span>
                        <div className="bonsai-greenhouse-order-actions">
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn"
                            onClick={() => void handleMoveCategory(category.id, -1)}
                            disabled={index === 0 || reorderBusyId !== null}
                            aria-label={`Subir ${category.name}`}
                          >
                            Subir
                          </button>
                          <button
                            type="button"
                            className="bonsai-greenhouse-row-btn"
                            onClick={() => void handleMoveCategory(category.id, 1)}
                            disabled={
                              index === sortedCategories.length - 1 || reorderBusyId !== null
                            }
                            aria-label={`Bajar ${category.name}`}
                          >
                            Bajar
                          </button>
                        </div>
                        {reordering && (
                          <span className="bonsai-greenhouse-cell-sub" role="status">
                            Guardando orden…
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="bonsai-greenhouse-product-cell">
                        <img
                          src={category.image}
                          alt=""
                          width={46}
                          height={46}
                          loading="lazy"
                          className="bonsai-greenhouse-thumb"
                        />
                        <div>
                          <span className="bonsai-greenhouse-cell-title">
                            {category.name}
                          </span>
                          <span className="bonsai-greenhouse-cell-sub">
                            {category.slug}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <p className="bonsai-greenhouse-category-description">
                        {category.description}
                      </p>
                    </td>
                    <td>
                      <span
                        className={`bonsai-greenhouse-pill ${
                          count > 0 ? 'is-neutral' : 'is-success'
                        }`}
                      >
                        {count === 1 ? '1 producto' : `${count} productos`}
                      </span>
                    </td>
                    <td>
                      <div className="bonsai-greenhouse-row-actions">
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn"
                          onClick={() => {
                            setEditingCategory(category);
                            setEditorOpen(true);
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn is-danger"
                          onClick={() => {
                            setDeleteTarget(category);
                            setDeleteError(null);
                          }}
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

      <CategoryForm
        open={editorOpen}
        initial={editingCategory}
        defaultOrder={nextOrder}
        onClose={handleFormClose}
        onSave={handleSaveCategory}
      />

      <Modal
        open={deleteTarget !== null}
        id="adminDeleteCategoryModal"
        titleId="adminDeleteCategoryModalTitle"
        onClose={closeDeleteModal}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        {deleteTarget && (
          <div className="bonsai-greenhouse-confirm">
            <h3
              className="bonsai-greenhouse-modal-title"
              id="adminDeleteCategoryModalTitle"
            >
              {dependentCount > 0
                ? `No se puede eliminar “${deleteTarget.name}”`
                : `Eliminar “${deleteTarget.name}”`}
            </h3>

            {deleteError && (
              <p
                className="bonsai-greenhouse-field-error bonsai-greenhouse-form-error mt-12"
                role="alert"
              >
                {deleteError}
              </p>
            )}

            {dependentCount > 0 ? (
              <>
                <p
                  className="bonsai-greenhouse-inline-notice mt-12"
                  role="alert"
                >
                  <strong>{deleteTarget.name}</strong> tiene{' '}
                  <strong>
                    {dependentCount}{' '}
                    {dependentCount === 1 ? 'producto dependiente' : 'productos dependientes'}
                  </strong>{' '}
                  (incluidos publicados, borradores y archivados). Reasigná o eliminá esos
                  productos a otra categoría antes de borrar esta.
                </p>
                <div className="bonsai-greenhouse-form-actions mt-20">
                  <button
                    type="button"
                    className="tf-btn secondary"
                    onClick={closeDeleteModal}
                  >
                    Cerrar
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-12">
                  Esta acción es irreversible y la categoría dejará de aparecer en los filtros
                  del catálogo, la Home y el formulario de productos. No tiene productos
                  asociados.
                </p>
                <div className="bonsai-greenhouse-form-actions mt-20">
                  <button
                    type="button"
                    className="tf-btn bonsai-greenhouse-danger-btn"
                    onClick={() => void confirmDelete()}
                    disabled={deleteBusy}
                    aria-busy={deleteBusy}
                  >
                    {deleteBusy ? 'Eliminando…' : 'Eliminar categoría'}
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
              </>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}
