import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Modal } from '../Modal';
import {
  MEDIA_LIBRARY,
  groupMediaAssets,
  searchMediaLibrary,
  type MediaAsset,
} from '../../lib/mediaLibrary';
import { normalizeImageRef, validateImageRef } from '../../lib/media';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

interface UploadPreview {
  url: string;
  name: string;
  size: number;
}

interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  /** `single` aplica la imagen al elegir; `multiple` permite marcar varias y confirmar. */
  mode?: 'single' | 'multiple';
  /** Selección inicial (en modo múltiple) o imagen actual (para resaltar en modo simple). */
  value?: string[];
  onConfirm: (refs: string[]) => void;
  title?: string;
  id?: string;
}

function formatMegabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaPicker({
  open,
  onClose,
  mode = 'single',
  value,
  onConfirm,
  title,
  id = 'mediaPickerModal',
}: MediaPickerProps) {
  const titleId = `${id}Title`;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [manualInput, setManualInput] = useState('');
  const [manualTouched, setManualTouched] = useState(false);
  const [manualPreviewFailed, setManualPreviewFailed] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<UploadPreview | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const objectUrlRef = useRef<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const clearUploadPreview = useCallback(() => {
    revokeObjectUrl();
    setUploadPreview(null);
  }, [revokeObjectUrl]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setManualInput('');
      setManualTouched(false);
      setManualPreviewFailed(false);
      setUploadError(null);
      setSelected(mode === 'multiple' ? [...(value ?? [])] : []);
    } else {
      clearUploadPreview();
      setUploadError(null);
      setManualInput('');
      setManualTouched(false);
      setManualPreviewFailed(false);
      setQuery('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    // `value` se lee solo al abrir para no pisar la selección mientras se elige.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode]);

  useEffect(
    () => () => {
      revokeObjectUrl();
    },
    [revokeObjectUrl],
  );

  const handleClose = useCallback(() => {
    clearUploadPreview();
    if (fileInputRef.current) fileInputRef.current.value = '';
    onClose();
  }, [clearUploadPreview, onClose]);

  const results = useMemo(() => searchMediaLibrary(query), [query]);
  const groups = useMemo(() => groupMediaAssets(results), [results]);

  const trimmedManual = manualInput.trim();
  const liveValidationError = validateImageRef(manualInput);
  const manualError =
    trimmedManual || manualTouched ? liveValidationError : null;
  const manualValid = Boolean(trimmedManual) && liveValidationError === null;
  const trimmedSelected = selected.includes(trimmedManual);

  const chooseAsset = (asset: MediaAsset) => {
    if (mode === 'single') {
      onConfirm([asset.path]);
      handleClose();
      return;
    }
    setSelected((previous) =>
      previous.includes(asset.path)
        ? previous.filter((path) => path !== asset.path)
        : [...previous, asset.path],
    );
  };

  const applyManualUrl = () => {
    setManualTouched(true);
    const error = validateImageRef(manualInput);
    if (error) return;
    const ref = normalizeImageRef(manualInput);
    if (mode === 'single') {
      onConfirm([ref]);
      handleClose();
      return;
    }
    if (!trimmedSelected) setSelected((previous) => [...previous, ref]);
    setManualInput('');
    setManualTouched(false);
    setManualPreviewFailed(false);
  };

  const removeSelected = (path: string) => {
    setSelected((previous) => previous.filter((item) => item !== path));
  };

  const confirmSelection = () => {
    if (mode === 'single') return;
    onConfirm(selected);
    handleClose();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    clearUploadPreview();
    setUploadError(null);
    if (!file) return;

    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      setUploadError(
        `Formato no admitido (${file.type || 'desconocido'}). Se aceptan JPG, PNG, WebP o GIF.`,
      );
      event.target.value = '';
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(
        `El archivo pesa ${formatMegabytes(file.size)} y supera el máximo de 5 MB.`,
      );
      event.target.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setUploadPreview({ url: objectUrl, name: file.name, size: file.size });
  };

  const discardUploadPreview = () => {
    clearUploadPreview();
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearSearch = () => {
    setQuery('');
    searchRef.current?.focus();
  };

  const selectedLabel = (path: string) =>
    MEDIA_LIBRARY.find((asset) => asset.path === path)?.name ?? path;

  return (
    <Modal
      open={open}
      id={id}
      titleId={titleId}
      onClose={handleClose}
      dialogClassName="bonsai-greenhouse-modal-dialog is-wide"
    >
      <div className="bonsai-greenhouse-media-picker">
        <header className="bonsai-greenhouse-media-header">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">Biblioteca local</p>
            <h2 className="bonsai-greenhouse-modal-title" id={titleId}>
              {title ?? (mode === 'multiple' ? 'Elegir imágenes' : 'Elegir imagen')}
            </h2>
            <p className="bonsai-greenhouse-muted mt-6">
              Elegí una imagen de <code>/images/bonsai</code>, escribí una URL http(s) o
              probá la subida simulada.
            </p>
          </div>
          <button
            type="button"
            className="bonsai-greenhouse-modal-close"
            onClick={handleClose}
            aria-label="Cerrar selector de imágenes"
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </header>

        <div className="bonsai-greenhouse-media-layout">
          <div className="bonsai-greenhouse-media-library">
            <div className="bonsai-greenhouse-media-search">
              <label htmlFor={`${id}-search`} className="bonsai-greenhouse-label">
                Buscar en la biblioteca
              </label>
              <div className="bonsai-greenhouse-media-search-row">
                <span className="icon icon-search" aria-hidden="true" />
                <input
                  id={`${id}-search`}
                  ref={searchRef}
                  type="search"
                  className="bonsai-greenhouse-input bonsai-greenhouse-media-search-input"
                  placeholder="Ej.: ficus, team, olivo…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  data-autofocus
                  autoComplete="off"
                />
                {query.trim() && (
                  <button
                    type="button"
                    className="tf-btn secondary bonsai-greenhouse-media-clear"
                    onClick={clearSearch}
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
              <p className="bonsai-greenhouse-media-count" aria-live="polite">
                {query.trim()
                  ? `Mostrando ${results.length} de ${MEDIA_LIBRARY.length} imágenes`
                  : `${MEDIA_LIBRARY.length} imágenes disponibles`}
              </p>
            </div>

            {results.length === 0 ? (
              <div className="bonsai-greenhouse-empty" role="status">
                <span className="icon icon-images" aria-hidden="true" />
                <p className="fw-5">
                  No hay imágenes que coincidan con «{query.trim()}».
                </p>
                <p className="bonsai-greenhouse-muted mt-8">
                  Probá con otro nombre de archivo o con «team».
                </p>
                <button
                  type="button"
                  className="tf-btn secondary bonsai-greenhouse-link-btn mt-12"
                  onClick={clearSearch}
                >
                  Limpiar búsqueda
                </button>
              </div>
            ) : (
              <div className="bonsai-greenhouse-media-groups">
                {groups.map((group) => (
                  <section
                    key={group.id}
                    className="bonsai-greenhouse-media-group"
                    aria-labelledby={`${id}-group-${group.id}`}
                  >
                    <h3
                      id={`${id}-group-${group.id}`}
                      className="bonsai-greenhouse-media-group-title"
                    >
                      {group.label}
                      <span>({group.items.length})</span>
                    </h3>
                    <ul className="bonsai-greenhouse-media-grid">
                      {group.items.map((asset) => {
                        const isSelected = selected.includes(asset.path);
                        const isCurrent = mode === 'single' && value?.includes(asset.path);
                        return (
                          <li key={asset.id}>
                            <button
                              type="button"
                              className={`bonsai-greenhouse-media-item${
                                isSelected || isCurrent ? ' is-selected' : ''
                              }`}
                              aria-pressed={
                                mode === 'multiple' ? isSelected : undefined
                              }
                              aria-label={
                                mode === 'single'
                                  ? `Elegir ${asset.name}`
                                  : `${isSelected ? 'Quitar' : 'Agregar'} ${asset.name}`
                              }
                              title={asset.path}
                              onClick={() => chooseAsset(asset)}
                            >
                              <span className="bonsai-greenhouse-media-thumb">
                                <img
                                  src={asset.path}
                                  alt={asset.name}
                                  loading="lazy"
                                />
                                {(isSelected || isCurrent) && (
                                  <span
                                    className="bonsai-greenhouse-media-check"
                                    aria-hidden="true"
                                  >
                                    <span className="icon icon-tick" />
                                  </span>
                                )}
                              </span>
                              <span className="bonsai-greenhouse-media-name">
                                {asset.name}
                              </span>
                              <span className="bonsai-greenhouse-media-path">
                                {asset.path}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>

          <aside className="bonsai-greenhouse-media-side">
            <section
              className="bonsai-greenhouse-media-panel"
              aria-labelledby={`${id}-url-title`}
            >
              <h3
                className="bonsai-greenhouse-media-panel-title"
                id={`${id}-url-title`}
              >
                URL manual
              </h3>
              <label htmlFor={`${id}-url`} className="bonsai-greenhouse-label">
                Ruta local o URL http(s)
              </label>
              <input
                id={`${id}-url`}
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="https://cdn.ejemplo.test/bonsai.jpg"
                value={manualInput}
                onChange={(event) => {
                  setManualInput(event.target.value);
                  setManualPreviewFailed(false);
                }}
                onBlur={() => {
                  if (manualInput.trim()) setManualTouched(true);
                }}
                aria-invalid={Boolean(manualError)}
                aria-describedby={
                  manualError ? `${id}-url-error` : `${id}-url-help`
                }
                autoComplete="off"
              />
              <p id={`${id}-url-help`} className="bonsai-greenhouse-media-help">
                Acepta rutas bajo <code>/images/bonsai/</code> o URLs{' '}
                <code>http://</code> / <code>https://</code>. Se rechazan{' '}
                <code>data:</code>, <code>blob:</code> y <code>javascript:</code>.
              </p>
              {manualError && (
                <p
                  id={`${id}-url-error`}
                  className="bonsai-greenhouse-field-error"
                  role="alert"
                >
                  {manualError}
                </p>
              )}
              {manualValid && (
                <div className="bonsai-greenhouse-media-preview">
                  {manualPreviewFailed ? (
                    <p className="bonsai-greenhouse-media-help">
                      No se pudo cargar la vista previa, pero la URL es válida.
                    </p>
                  ) : (
                    <img
                      src={trimmedManual}
                      alt={`Vista previa de ${trimmedManual}`}
                      onError={() => setManualPreviewFailed(true)}
                    />
                  )}
                  <span className="bonsai-greenhouse-media-preview-label">
                    Vista previa de la URL
                  </span>
                </div>
              )}
              <button
                type="button"
                className="tf-btn primary bonsai-greenhouse-link-btn"
                onClick={applyManualUrl}
              >
                {mode === 'multiple' ? 'Agregar URL' : 'Usar esta URL'}
              </button>
            </section>

            <section
              className="bonsai-greenhouse-media-panel"
              aria-labelledby={`${id}-upload-title`}
            >
              <h3
                className="bonsai-greenhouse-media-panel-title"
                id={`${id}-upload-title`}
              >
                Subida simulada
              </h3>
              <p
                className="bonsai-greenhouse-inline-notice bonsai-greenhouse-media-simulated-note"
                id={`${id}-upload-help`}
              >
                Subida simulada: el archivo no se sube a ningún servidor, no se
                asigna al formulario y no se guarda en IndexedDB.
              </p>
              <label htmlFor={`${id}-file`} className="bonsai-greenhouse-label">
                Archivo JPG, PNG, WebP o GIF (máx. 5 MB)
              </label>
              <input
                id={`${id}-file`}
                ref={fileInputRef}
                type="file"
                className="bonsai-greenhouse-upload-input"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                aria-describedby={`${id}-upload-help${
                  uploadError ? ` ${id}-upload-error` : ''
                }`}
              />
              {uploadError && (
                <p
                  id={`${id}-upload-error`}
                  className="bonsai-greenhouse-field-error"
                  role="alert"
                >
                  {uploadError}
                </p>
              )}
              {uploadPreview && (
                <div className="bonsai-greenhouse-media-upload-preview">
                  <img
                    src={uploadPreview.url}
                    alt={`Vista previa temporal de ${uploadPreview.name}`}
                  />
                  <div>
                    <p className="bonsai-greenhouse-media-upload-name">
                      {uploadPreview.name}
                    </p>
                    <p className="bonsai-greenhouse-media-help">
                      {formatMegabytes(uploadPreview.size)} · Vista previa temporal
                      (no persistente)
                    </p>
                    <button
                      type="button"
                      className="tf-btn secondary bonsai-greenhouse-link-btn mt-8"
                      onClick={discardUploadPreview}
                    >
                      Descartar vista previa
                    </button>
                  </div>
                </div>
              )}
            </section>

            {mode === 'multiple' && selected.length > 0 && (
              <section
                className="bonsai-greenhouse-media-panel"
                aria-labelledby={`${id}-selected-title`}
              >
                <h3
                  className="bonsai-greenhouse-media-panel-title"
                  id={`${id}-selected-title`}
                >
                  Selección actual ({selected.length})
                </h3>
                <ul className="bonsai-greenhouse-media-selected-list">
                  {selected.map((path) => (
                    <li key={path}>
                      <span>{selectedLabel(path)}</span>
                      <button
                        type="button"
                        className="bonsai-greenhouse-text-btn"
                        onClick={() => removeSelected(path)}
                        aria-label={`Quitar ${selectedLabel(path)}`}
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>

        <footer className="bonsai-greenhouse-media-footer">
          {mode === 'multiple' ? (
            <p className="bonsai-greenhouse-muted">
              {selected.length === 0
                ? 'Marcá una o más imágenes para agregarlas en orden.'
                : `${selected.length} ${
                    selected.length === 1 ? 'imagen seleccionada' : 'imágenes seleccionadas'
                  }`}
            </p>
          ) : (
            <p className="bonsai-greenhouse-muted">
              Tocá una imagen para usarla o aplicá una URL manual.
            </p>
          )}
          <div className="bonsai-greenhouse-form-actions">
            <button
              type="button"
              className="tf-btn secondary"
              onClick={handleClose}
            >
              Cancelar
            </button>
            {mode === 'multiple' && (
              <button
                type="button"
                className="tf-btn primary"
                onClick={confirmSelection}
                disabled={selected.length === 0}
              >
                {selected.length === 1
                  ? 'Usar 1 imagen'
                  : `Usar ${selected.length} imágenes`}
              </button>
            )}
          </div>
        </footer>
      </div>
    </Modal>
  );
}
