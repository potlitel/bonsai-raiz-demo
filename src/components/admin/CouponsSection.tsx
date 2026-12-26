import { useCallback, useMemo, useState } from 'react';
import { adminRepository } from '../../db/adminRepository';
import { commerceErrorMessage } from '../../state/commerceError';
import { useStore } from '../../state/StoreContext';
import { useToast } from '../../state/ToastContext';
import type { CouponRecord } from '../../types';
import { Modal } from '../Modal';
import { CouponForm } from './CouponForm';

interface CouponsSectionProps {
  coupons: CouponRecord[];
  onRefresh: () => Promise<void>;
}

export function CouponsSection({ coupons, onRefresh }: CouponsSectionProps) {
  const { db } = useStore();
  const { toast } = useToast();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<CouponRecord | null>(null);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponRecord | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const sortedCoupons = useMemo(
    () => [...coupons].sort((a, b) => a.code.localeCompare(b.code)),
    [coupons],
  );
  const activeCount = sortedCoupons.filter((coupon) => coupon.active).length;
  const totalCount = sortedCoupons.length;
  const summary = `${activeCount} ${
    activeCount === 1 ? 'cupón activo' : 'cupones activos'
  } de ${totalCount} ${totalCount === 1 ? 'total' : 'totales'}`;

  const openCreateEditor = () => {
    setEditingCoupon(null);
    setEditorOpen(true);
  };

  const openEditEditor = (coupon: CouponRecord) => {
    setEditingCoupon(coupon);
    setEditorOpen(true);
  };

  const handleFormClose = useCallback(() => {
    setEditorOpen(false);
    setEditingCoupon(null);
  }, []);

  const handleSaveCoupon = useCallback(
    async (draft: { code: string; value: number; active: boolean }) => {
      if (!db) {
        throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      }
      if (editingCoupon) {
        await adminRepository.updateCouponValue(db, editingCoupon.code, draft.value);
        await onRefresh();
        toast.success(`Cupón ${editingCoupon.code} actualizado.`);
        return;
      }
      const created = await adminRepository.createCoupon(db, draft);
      await onRefresh();
      toast.success(`Cupón ${created.code} creado.`);
    },
    [db, editingCoupon, onRefresh, toast],
  );

  const handleToggleActive = async (coupon: CouponRecord) => {
    if (!db) {
      toast.error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      return;
    }
    setBusyCode(coupon.code);
    try {
      await adminRepository.setCouponActive(db, coupon.code, !coupon.active);
      await onRefresh();
      toast.success(
        !coupon.active
          ? `Cupón ${coupon.code} activado.`
          : `Cupón ${coupon.code} desactivado.`,
      );
    } catch (error) {
      toast.error(commerceErrorMessage(error, 'No se pudo actualizar el estado del cupón.'));
    } finally {
      setBusyCode(null);
    }
  };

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
      await adminRepository.deleteCoupon(db, deleteTarget.code);
      await onRefresh();
      toast.success(`Cupón ${deleteTarget.code} eliminado.`);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(commerceErrorMessage(error, 'No se pudo eliminar el cupón.'));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-coupons-title">
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Promociones</p>
          <h2 id="greenhouse-coupons-title" className="bonsai-greenhouse-section-title">
            Cupones ({totalCount})
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Creá cupones porcentuales, editá su descuento y activalos o desactivalos. Solo los
            cupones activos se aceptan en el checkout y se revalidan al confirmar el pedido.
          </p>
          <p className="bonsai-greenhouse-coupon-summary" role="status">
            {summary}
          </p>
        </div>
        <button type="button" className="tf-btn primary" onClick={openCreateEditor}>
          <span className="icon icon-plus" aria-hidden="true" />
          Nuevo cupón
        </button>
      </div>

      {sortedCoupons.length === 0 ? (
        <div className="bonsai-greenhouse-empty" role="status">
          <span className="icon icon-sale-home" aria-hidden="true" />
          <p className="fw-5">Todavía no hay cupones.</p>
          <p className="bonsai-greenhouse-muted mt-8">
            Creá un cupón porcentual para ofrecer descuentos en el checkout.
          </p>
          <button
            type="button"
            className="tf-btn primary bonsai-greenhouse-link-btn mt-12"
            onClick={openCreateEditor}
          >
            Crear primer cupón
          </button>
        </div>
      ) : (
        <div className="bonsai-greenhouse-table-wrap">
          <table className="bonsai-greenhouse-table bonsai-greenhouse-coupons-table">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Descuento</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sortedCoupons.map((coupon) => {
                const busy = busyCode === coupon.code;
                return (
                  <tr key={coupon.code}>
                    <td>
                      <code className="bonsai-greenhouse-coupon-code">{coupon.code}</code>
                    </td>
                    <td>
                      <span className="bonsai-greenhouse-coupon-discount">
                        {coupon.value} %
                      </span>
                    </td>
                    <td>
                      <span
                        className={`bonsai-greenhouse-pill ${
                          coupon.active ? 'is-success' : 'is-neutral'
                        }`}
                      >
                        {coupon.active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="bonsai-greenhouse-row-actions">
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn"
                          onClick={() => openEditEditor(coupon)}
                          disabled={busy}
                        >
                          Editar valor
                        </button>
                        <button
                          type="button"
                          className={`bonsai-greenhouse-row-btn ${
                            coupon.active ? '' : 'is-primary'
                          }`}
                          onClick={() => void handleToggleActive(coupon)}
                          disabled={busy}
                        >
                          {busy ? 'Guardando…' : coupon.active ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          type="button"
                          className="bonsai-greenhouse-row-btn is-danger"
                          onClick={() => {
                            setDeleteTarget(coupon);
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

      <CouponForm
        open={editorOpen}
        initial={editingCoupon}
        onClose={handleFormClose}
        onSave={handleSaveCoupon}
      />

      <Modal
        open={deleteTarget !== null}
        id="adminDeleteCouponModal"
        titleId="adminDeleteCouponModalTitle"
        onClose={closeDeleteModal}
        dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
      >
        {deleteTarget && (
          <div className="bonsai-greenhouse-confirm">
            <h3 className="bonsai-greenhouse-modal-title" id="adminDeleteCouponModalTitle">
              Eliminar cupón “{deleteTarget.code}”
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
              Esta acción es irreversible y el cupón dejará de aceptarse en nuevos checkouts.
              Los pedidos existentes conservan su código, descuento y total sin cambios.
            </p>
            <div className="bonsai-greenhouse-form-actions mt-20">
              <button
                type="button"
                className="tf-btn primary bonsai-greenhouse-danger-btn"
                onClick={() => void confirmDelete()}
                disabled={deleteBusy}
              >
                {deleteBusy ? 'Eliminando…' : 'Eliminar cupón'}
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
