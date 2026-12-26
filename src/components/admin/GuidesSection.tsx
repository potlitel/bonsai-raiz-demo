import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminRepository } from '../../db/adminRepository';
import { articleStatusLabel } from '../../lib/editorial';
import { formatDate } from '../../lib/format';
import { commerceErrorMessage } from '../../state/commerceError';
import { useStore } from '../../state/StoreContext';
import { useToast } from '../../state/ToastContext';
import type { Article } from '../../types';
import { Modal } from '../Modal';
import { GuideForm, type GuideSaveMode } from './GuideForm';
import { GuidePreviewModal } from './GuidePreviewModal';

interface GuidesSectionProps {
  articles: Article[];
  onRefresh: () => Promise<void>;
  openCreate?: boolean;
  onActionHandled?: () => void;
}

export function GuidesSection({
  articles,
  onRefresh,
  openCreate = false,
  onActionHandled,
}: GuidesSectionProps) {
  const { db } = useStore();
  const { toast } = useToast();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [rowPreview, setRowPreview] = useState<Article | null>(null);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          articles
            .map((article) => article.category.trim())
            .filter((category) => category.length > 0),
        ),
      ).sort((a, b) => a.localeCompare(b, 'es')),
    [articles],
  );

  useEffect(() => {
    if (!openCreate) return;
    setEditingArticle(null);
    setEditorOpen(true);
  }, [openCreate]);

  const openCreateEditor = () => {
    setEditingArticle(null);
    setEditorOpen(true);
  };

  const handleFormClose = useCallback(() => {
    setEditorOpen(false);
    setEditingArticle(null);
    onActionHandled?.();
  }, [onActionHandled]);

  const handleSaveArticle = useCallback(
    async (article: Article, mode: GuideSaveMode) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      if (mode === 'publish') {
        const savedDraft = await adminRepository.saveArticle(db, article);
        const published = await adminRepository.publishArticle(db, savedDraft.id);
        await onRefresh();
        toast.success(
          `Guía “${published.title}” publicada y visible en /guias.`,
        );
        return;
      }
      const isNew = !article.id;
      const saved = await adminRepository.saveArticle(db, article);
      await onRefresh();
      if (mode === 'draft') {
        toast.success(
          isNew ? 'Guía creada como borrador.' : 'Borrador guardado.',
        );
      } else {
        toast.success(`Cambios de “${saved.title}” guardados.`);
      }
    },
    [db, onRefresh, toast],
  );

  const handleTogglePublish = async (article: Article) => {
    if (!db) {
      toast.error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    setStatusBusyId(article.id);
    try {
      if (article.status === 'publicado') {
        const saved = await adminRepository.unpublishArticle(db, article.id);
        await onRefresh();
        toast.success(
          `“${saved.title}” pasó a borrador y dejó de ser visible en la tienda.`,
        );
      } else {
        const saved = await adminRepository.publishArticle(db, article.id);
        await onRefresh();
        toast.success(`“${saved.title}” fue publicada y ya es visible en /guias.`);
      }
    } catch (error) {
      toast.error(
        commerceErrorMessage(error, 'No se pudo actualizar el estado de la guía.'),
      );
    } finally {
      setStatusBusyId(null);
    }
  };

  const handleUnpublishFromEditor = useCallback(
    async (article: Article) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      const saved = await adminRepository.unpublishArticle(db, article.id);
      await onRefresh();
      toast.success(
        `“${saved.title}” pasó a borrador. Su contenido se conserva en el editor.`,
      );
    },
    [db, onRefresh, toast],
  );

  const handleDeleteArticle = useCallback(
    async (article: Article) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      await adminRepository.deleteArticle(db, article.id);
      await onRefresh();
      toast.success(`Guía “${article.title}” eliminada.`);
    },
    [db, onRefresh, toast],
  );

  const closeDeleteModal = () => {
    if (deleteBusy) return;
    setDeleteTarget(null);
    setDeleteError(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await handleDeleteArticle(deleteTarget);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(commerceErrorMessage(error, 'No se pudo eliminar la guía.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-guides-title">
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Contenido editorial</p>
          <h2 id="greenhouse-guides-title" className="bonsai-greenhouse-section-title">
            Guías ({articles.length})
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Escribí guías con bloques ordenados, guardá borradores y publicalas en /guias.
            Las guías en borrador solo son visibles en esta sección y en la vista previa.
          </p>
        </div>
        <button type="button" className="tf-btn primary" onClick={openCreateEditor}>
          <span className="icon icon-plus" aria-hidden="true" />
          Nueva guía
        </button>
      </div>

      {articles.length === 0 ? (
        <div className="bonsai-greenhouse-empty" role="status">
          <span className="icon icon-bookmark" aria-hidden="true" />
          <p className="fw-5">Todavía no hay guías.</p>
          <p className="bonsai-greenhouse-muted mt-8">
            Creá la primera guía de cuidados para compartirla en /guias, Home y /cuenta.
          </p>
          <button
            type="button"
            className="tf-btn primary bonsai-greenhouse-link-btn mt-12"
            onClick={openCreateEditor}
          >
            Crear primera guía
          </button>
        </div>
      ) : (
        <div className="bonsai-greenhouse-table-wrap">
          <table className="bonsai-greenhouse-table bonsai-greenhouse-guides-table">
            <thead>
              <tr>
                <th scope="col">Título</th>
                <th scope="col">Categoría</th>
                <th scope="col">Autor</th>
                <th scope="col">Estado</th>
                <th scope="col">Actualizada</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => {
                const busy = statusBusyId === article.id;
                return (
                  <tr key={article.id}>
                    <td>
                      <div className="bonsai-greenhouse-product-cell">
                        {article.image.trim() ? (
                          <img
                            src={article.image}
                            alt=""
                            width={46}
                            height={46}
                            loading="lazy"
                            className="bonsai-greenhouse-thumb"
                          />
                        ) : (
                          <span
                            className="bonsai-greenhouse-thumb bonsai-greenhouse-guide-thumb-empty"
                            aria-hidden="true"
                          >
                            <span className="icon icon-bookmark" />
                          </span>
                        )}
                        <div>
                          <span className="bonsai-greenhouse-cell-title">
                            {article.title}
                          </span>
                          <span className="bonsai-greenhouse-cell-sub">
                            /guias/{article.slug}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>{article.category || 'Sin categoría'}</td>
                    <td>{article.author || 'Sin autor'}</td>
                    <td>
                      <div className="bonsai-greenhouse-guide-status-cell">
                        <span
                          className={`bonsai-greenhouse-pill ${
                            article.status === 'publicado' ? 'is-success' : 'is-warning'
                          }`}
                        >
                          {articleStatusLabel(article.status)}
                        </span>
                        {article.featured === 1 && (
                          <span className="bonsai-greenhouse-guide-featured-pill">
                            Destacada
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <time dateTime={article.updatedAt}>
                        {formatDate(article.updatedAt)}
                      </time>
                    </td>
                    <td>
                      <div className="bonsai-greenhouse-row-actions">
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn"
                          onClick={() => {
                            setEditingArticle(article);
                            setEditorOpen(true);
                          }}
                          disabled={busy}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn is-link"
                          onClick={() => setRowPreview(article)}
                          disabled={busy}
                        >
                          Previsualizar
                        </button>
                        <button
                          type="button"
                          className={`bonsai-greenhouse-row-btn ${
                            article.status === 'borrador' ? 'is-primary' : ''
                          }`}
                          onClick={() => void handleTogglePublish(article)}
                          disabled={busy}
                        >
                          {busy
                            ? 'Guardando…'
                            : article.status === 'publicado'
                              ? 'Despublicar'
                              : 'Publicar'}
                        </button>
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn is-danger"
                          onClick={() => {
                            setDeleteTarget(article);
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

      <GuideForm
        open={editorOpen}
        initial={editingArticle}
        categoryOptions={categoryOptions}
        onClose={handleFormClose}
        onSave={handleSaveArticle}
        onUnpublish={handleUnpublishFromEditor}
        onDelete={handleDeleteArticle}
      />

      <GuidePreviewModal article={rowPreview} onClose={() => setRowPreview(null)} />

      <Modal
        open={deleteTarget !== null}
        id="adminDeleteGuideModal"
        titleId="adminDeleteGuideModalTitle"
        onClose={closeDeleteModal}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        {deleteTarget && (
          <div className="bonsai-greenhouse-confirm">
            <h3 className="bonsai-greenhouse-modal-title" id="adminDeleteGuideModalTitle">
              Eliminar “{deleteTarget.title}”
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
