import { articleStatusLabel } from '../../lib/editorial';
import type { Article } from '../../types';
import { Modal } from '../Modal';
import { GuideArticleView } from '../GuideArticleView';

interface GuidePreviewModalProps {
  article: Article | null;
  onClose: () => void;
  /** `true` cuando muestra cambios del editor que todavía no se guardaron. */
  unsaved?: boolean;
  id?: string;
}

export function GuidePreviewModal({
  article,
  onClose,
  unsaved = false,
  id = 'adminGuidePreviewModal',
}: GuidePreviewModalProps) {
  if (!article) return null;
  const titleId = `${id}Title`;

  let note: string;
  if (unsaved) {
    note =
      'Estás viendo cambios sin guardar: la guía persistida y la tienda pública no cambian.';
  } else if (article.status === 'publicado') {
    note = 'La guía está publicada; esta es la misma presentación del detalle público.';
  } else {
    note = 'La guía está en borrador y no es visible en /guias hasta publicarla.';
  }

  return (
    <Modal
      open
      id={id}
      titleId={titleId}
      onClose={onClose}
      dialogClassName="bonsai-greenhouse-modal-dialog is-wide"
    >
      <div className="bonsai-greenhouse-modal-body bonsai-greenhouse-modal bonsai-greenhouse-guide-preview">
        <header className="bonsai-greenhouse-modal-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">Vista previa administrativa</p>
            <h2 className="bonsai-greenhouse-modal-title" id={titleId}>
              {unsaved ? 'Vista previa de la guía' : 'Vista previa de la guía guardada'}
            </h2>
            <p className="bonsai-greenhouse-muted mt-6">
              Estado: <strong>{articleStatusLabel(article.status)}</strong>. La vista previa no
              modifica el estado ni el contenido persistido.
            </p>
          </div>
          <button
            type="button"
            className="bonsai-greenhouse-modal-close"
            onClick={onClose}
            aria-label="Cerrar vista previa de la guía"
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </header>

        <p className="bonsai-greenhouse-guide-preview-banner" role="note">
          <strong>VISTA PREVIA ADMINISTRATIVA</strong>
          <span>{note}</span>
        </p>

        <div className="bonsai-greenhouse-guide-preview-frame">
          <GuideArticleView article={article} titleTag="h2" />
        </div>

        <div className="bonsai-greenhouse-form-actions bonsai-greenhouse-modal-actions">
          <button type="button" className="tf-btn primary" onClick={onClose}>
            Cerrar vista previa
          </button>
        </div>
      </div>
    </Modal>
  );
}
