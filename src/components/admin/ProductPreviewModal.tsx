import type { Product } from '../../types';
import { Modal } from '../Modal';
import { ProductGallery } from '../ProductGallery';
import { formatDate, formatUsd } from '../../lib/format';
import { productStatusLabel } from '../../lib/editorial';
import {
  difficultyLabel,
  productFlags,
  productImages,
} from '../../lib/product';

interface ProductPreviewModalProps {
  product: Product | null;
  categoryName: string;
  onClose: () => void;
}

export function ProductPreviewModal({
  product,
  categoryName,
  onClose,
}: ProductPreviewModalProps) {
  if (!product) return null;
  const inStock = product.stock > 0;
  const flags = productFlags(product);
  const specs = [
    { label: 'Especie', value: product.species || 'Sin especificar' },
    { label: 'Edad', value: `${product.ageYears} años` },
    { label: 'Altura', value: `${product.heightCm} cm` },
    { label: 'Maceta', value: product.pot || 'Sin especificar' },
    { label: 'Dificultad', value: difficultyLabel(product.difficulty) },
  ];

  return (
    <Modal
      open
      id="adminProductPreviewModal"
      titleId="adminProductPreviewModalTitle"
      onClose={onClose}
      dialogClassName="bonsai-greenhouse-modal-dialog is-wide"
    >
      <div className="bonsai-greenhouse-modal-body bonsai-greenhouse-modal bonsai-greenhouse-preview">
        <header className="bonsai-greenhouse-modal-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">Vista previa administrativa</p>
            <h2 className="bonsai-greenhouse-modal-title" id="adminProductPreviewModalTitle">
              {product.name}
            </h2>
            <p className="bonsai-greenhouse-muted mt-6">
              Ficha completa con los datos guardados. El estado no cambia al previsualizar.
            </p>
          </div>
          <button
            type="button"
            className="bonsai-greenhouse-modal-close"
            onClick={onClose}
            aria-label="Cerrar vista previa del producto"
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </header>

        <p className="bonsai-greenhouse-inline-notice" role="note">
          <strong>Vista previa:</strong> este producto está en estado{' '}
          <strong>{productStatusLabel(product.status)}</strong>.
          {product.status !== 'publicado'
            ? ' No es visible ni comprable en la tienda pública.'
            : ' También podés abrirlo en la tienda desde “Ver en tienda”.'}
        </p>

        <div className="bonsai-greenhouse-preview-grid mt-16">
          <div className="bonsai-greenhouse-preview-gallery">
            <ProductGallery
              key={`${product.id}-${product.updatedAt}`}
              images={productImages(product)}
              name={product.name}
              badges={
                <>
                  {flags.map((flag, index) => (
                    <span key={flag} className={`flag-tag ${index === 0 ? 'success' : 'style-1'}`}>
                      {flag}
                    </span>
                  ))}
                  {!inStock && <span className="flag-tag bonsai-flag-out">Agotado</span>}
                </>
              }
            />
          </div>

          <div className="bonsai-greenhouse-preview-info">
            <div className="bonsai-greenhouse-preview-badges">
              {flags.map((flag, index) => (
                <span key={flag} className={`flag-tag ${index === 0 ? 'success' : 'style-1'}`}>
                  {flag}
                </span>
              ))}
              <span
                className={`bonsai-greenhouse-pill ${
                  product.status === 'publicado'
                    ? 'is-success'
                    : product.status === 'borrador'
                      ? 'is-warning'
                      : 'is-neutral'
                }`}
              >
                {productStatusLabel(product.status)}
              </span>
              {!inStock && <span className="flag-tag bonsai-flag-out">Agotado</span>}
            </div>

            <p className="bonsai-greenhouse-preview-price">{formatUsd(product.priceCents)}</p>
            {typeof product.compareAtCents === 'number' &&
              product.compareAtCents > product.priceCents && (
                <p className="bonsai-greenhouse-preview-compare">
                  Precio anterior: {formatUsd(product.compareAtCents)}
                </p>
              )}

            <p className="bonsai-greenhouse-preview-description">
              {product.description || 'Sin descripción por el momento.'}
            </p>

            <dl className="bonsai-greenhouse-preview-specs">
              <div>
                <dt>Categoría</dt>
                <dd>{categoryName || 'Sin categoría'}</dd>
              </div>
              <div>
                <dt>Stock</dt>
                <dd>{inStock ? `${product.stock} unidades` : 'Agotado'}</dd>
              </div>
              {specs.map((spec) => (
                <div key={spec.label}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
              <div>
                <dt>Slug</dt>
                <dd>{product.slug}</dd>
              </div>
              <div>
                <dt>Actualizado</dt>
                <dd>{formatDate(product.updatedAt)}</dd>
              </div>
            </dl>

            {product.images.length === 0 && (
              <p className="bonsai-greenhouse-field-error" role="alert">
                El producto no tiene imágenes cargadas; se muestra la imagen genérica.
              </p>
            )}
          </div>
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
