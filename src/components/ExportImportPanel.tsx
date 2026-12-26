import { useRef, useState, type ChangeEvent } from 'react';
import {
  downloadBackup,
  exportBackup,
  importBackup,
  resetSeed,
  validateBackup,
  type BackupFile,
} from '../db/adminRepository';
import { commerceErrorMessage } from '../state/commerceError';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { useFavorites } from '../state/FavoritesContext';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';
import { formatDate } from '../lib/format';
import { Modal } from './Modal';

interface ExportImportPanelProps {
  onDataChanged?: () => Promise<void> | void;
}

export function ExportImportPanel({ onDataChanged }: ExportImportPanelProps) {
  const { db, refresh: refreshStore } = useStore();
  const { refreshSession } = useAuth();
  const { refresh: refreshCart } = useCart();
  const { refresh: refreshFavorites } = useFavorites();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<BackupFile | null>(null);

  const reloadAll = async () => {
    await refreshStore();
    await refreshCart();
    await refreshFavorites();
    await onDataChanged?.();
    await refreshSession();
  };

  const handleExport = async () => {
    setError(null);
    if (!db) {
      setError('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    try {
      const backup = await exportBackup(db);
      downloadBackup(backup);
      toast.success('Respaldo exportado.');
    } catch (exportError) {
      setError(commerceErrorMessage(exportError, 'No se pudo exportar el respaldo.'));
    }
  };

  const handleReset = async () => {
    setError(null);
    if (!db) return;
    setBusy(true);
    try {
      await resetSeed(db);
      setConfirmReset(false);
      await reloadAll();
      toast.success('Datos demo restablecidos al seed.');
    } catch (resetError) {
      setError(commerceErrorMessage(resetError, 'No se pudieron restablecer los datos demo.'));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError(null);
    if (!file) return;
    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('El archivo no es un JSON válido.');
      }
      const backup = validateBackup(parsed);
      setPendingImport(backup);
    } catch (importError) {
      setError(
        commerceErrorMessage(importError, 'El archivo no es un respaldo válido.'),
      );
    }
  };

  const handleImport = async () => {
    if (!db || !pendingImport) return;
    setError(null);
    setBusy(true);
    try {
      await importBackup(db, pendingImport);
      setPendingImport(null);
      await reloadAll();
      toast.success('Respaldo importado correctamente.');
    } catch (importError) {
      setError(commerceErrorMessage(importError, 'No se pudo importar el respaldo.'));
    } finally {
      setBusy(false);
    }
  };

  const pendingCounts = pendingImport
    ? Object.entries(pendingImport.stores)
        .map(([name, records]) => `${name}: ${records.length}`)
        .join(' · ')
    : '';

  return (
    <div className="bonsai-admin-datos">
      <p className="bonsai-greenhouse-inline-notice" role="note">
        Administración local de demostración: estos datos viven solo en este navegador.
        Exportar genera un respaldo JSON con <strong>esquema v2</strong> y los 11 almacenes
        excepto la sesión activa; importar acepta respaldos v2 y v1.
      </p>

      {error && (
        <p className="bonsai-field-error bonsai-form-error mt-16" role="alert">
          {error}
        </p>
      )}

      <div className="flat-account bg-surface bonsai-greenhouse-card mt-20">
        <h2 className="bonsai-greenhouse-card-title">Restablecer datos demo</h2>
        <p className="bonsai-greenhouse-muted mt-12">
          Restaura el seed v2 (productos, categorías, guías, reseñas, cupones, contenido y
          settings), conserva usuarios, pedidos, contador de pedidos y tu sesión, y sanea
          carrito y favoritos huérfanos.
        </p>
        <button
          type="button"
          className="tf-btn secondary mt-16"
          onClick={() => setConfirmReset(true)}
          disabled={busy}
        >
          Restablecer datos demo
        </button>
      </div>

      <div className="flat-account bg-surface bonsai-greenhouse-card mt-20">
        <h2 className="bonsai-greenhouse-card-title">Respaldo JSON</h2>
        <p className="bonsai-greenhouse-muted mt-12">
          Exportá una copia completa de la base local en esquema v2 o importá un respaldo
          v1/v2. Importar reemplaza todos los datos en una transacción atómica; la sesión
          actual se conserva y los archivos inválidos se rechazan sin cambiar nada.
        </p>
        <div className="bonsai-greenhouse-form-actions mt-16">
          <button type="button" className="tf-btn primary" onClick={() => void handleExport()}>
            Exportar JSON
          </button>
          <button
            type="button"
            className="tf-btn secondary"
            onClick={() => fileRef.current?.click()}
          >
            Importar JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="visually-hidden"
            aria-label="Seleccionar archivo de respaldo JSON"
            onChange={(event) => void handleFile(event)}
          />
        </div>
      </div>

      <Modal
        open={confirmReset}
        id="adminResetModal"
        titleId="adminResetModalTitle"
        onClose={() => setConfirmReset(false)}
      >
        <div className="bonsai-greenhouse-confirm">
          <h3 className="bonsai-greenhouse-modal-title text-center" id="adminResetModalTitle">
            Restablecer datos demo
          </h3>
          <p className="mt-16 text-variant-1 text-center">
            Se restaurará el catálogo y el contenido del seed. Los pedidos y usuarios se
            conservan. ¿Continuar?
          </p>
          <div className="bonsai-greenhouse-form-actions mt-20 justify-content-center">
            <button
              type="button"
              className="tf-btn primary"
              onClick={() => void handleReset()}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? 'Restableciendo…' : 'Sí, restablecer'}
            </button>
            <button
              type="button"
              className="tf-btn secondary"
              onClick={() => setConfirmReset(false)}
              disabled={busy}
            >
              Cancelar
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={pendingImport !== null}
        id="adminImportModal"
        titleId="adminImportModalTitle"
        onClose={() => setPendingImport(null)}
      >
        <div className="bonsai-greenhouse-confirm">
          <h3 className="bonsai-greenhouse-modal-title text-center" id="adminImportModalTitle">
            Importar respaldo
          </h3>
          {pendingImport && (
            <p className="mt-16 text-variant-1 text-center">
              Respaldo del {formatDate(pendingImport.exportedAt)} · esquema v
              {pendingImport.schemaVersion}
              <br />
              <span className="caption-1">{pendingCounts}</span>
              <br />
              <strong className="text-black">
                Se reemplazarán todos los datos locales actuales (excepto tu sesión).
              </strong>
            </p>
          )}
          <div className="bonsai-greenhouse-form-actions mt-20 justify-content-center">
            <button
              type="button"
              className="tf-btn primary"
              onClick={() => void handleImport()}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? 'Importando…' : 'Sí, importar'}
            </button>
            <button
              type="button"
              className="tf-btn secondary"
              onClick={() => setPendingImport(null)}
              disabled={busy}
            >
              Cancelar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
