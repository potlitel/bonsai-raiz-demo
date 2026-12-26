import { useEffect, useState, type FormEvent } from 'react';
import type { CouponRecord } from '../../types';
import { Modal } from '../Modal';

interface CouponFormProps {
  open: boolean;
  initial: CouponRecord | null;
  onClose: () => void;
  onSave: (draft: { code: string; value: number; active: boolean }) => Promise<void>;
}

interface FormState {
  code: string;
  value: string;
  active: boolean;
}

type FormErrors = Partial<Record<'code' | 'value' | 'form', string>>;

const CODE_RE = /^[A-Z0-9][A-Z0-9_-]{2,23}$/;

function toFormState(coupon: CouponRecord | null): FormState {
  if (!coupon) return { code: '', value: '10', active: true };
  return { code: coupon.code, value: String(coupon.value), active: coupon.active };
}

export function CouponForm({ open, initial, onClose, onSave }: CouponFormProps) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(toFormState(initial));
      setErrors({});
      setSaving(false);
    }
  }, [open, initial]);

  const setCode = (value: string) => {
    setForm((previous) => ({ ...previous, code: value }));
    setErrors((previous) => ({ ...previous, code: undefined, form: undefined }));
  };

  const setValue = (value: string) => {
    setForm((previous) => ({ ...previous, value }));
    setErrors((previous) => ({ ...previous, value: undefined, form: undefined }));
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};
    if (!initial) {
      const normalized = form.code.trim().toUpperCase();
      if (!CODE_RE.test(normalized)) {
        nextErrors.code =
          'El código debe tener entre 3 y 24 caracteres y usar solo letras mayúsculas, números, guiones o guiones bajos, empezando por letra o número.';
      }
    }
    const trimmedValue = form.value.trim();
    const numeric = Number(trimmedValue);
    if (
      !/^\d+$/.test(trimmedValue) ||
      !Number.isSafeInteger(numeric) ||
      numeric < 1 ||
      numeric > 100
    ) {
      nextErrors.value = 'Escribe un descuento entero entre 1 y 100.';
    }
    return nextErrors;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSaving(true);
    try {
      await onSave({
        code: form.code.trim().toUpperCase(),
        value: Number(form.value.trim()),
        active: form.active,
      });
      onClose();
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : 'No se pudo guardar el cupón.';
      if (/código/i.test(message)) {
        setErrors({ code: message });
      } else if (/descuento|valor/i.test(message)) {
        setErrors({ value: message });
      } else {
        setErrors({ form: message });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      id="adminCouponModal"
      titleId="adminCouponModalTitle"
      onClose={onClose}
      dialogClassName="bonsai-greenhouse-modal-dialog is-narrow"
    >
      <div className="bonsai-greenhouse-modal-body bonsai-greenhouse-modal">
        <header className="bonsai-greenhouse-modal-head">
          <div>
            <p className="bonsai-greenhouse-card-eyebrow">
              {initial ? 'Cupones · Editar' : 'Cupones · Nuevo'}
            </p>
            <h2 className="bonsai-greenhouse-modal-title" id="adminCouponModalTitle">
              {initial ? `Editar cupón ${initial.code}` : 'Nuevo cupón'}
            </h2>
            <p className="bonsai-greenhouse-muted mt-6">
              {initial
                ? 'El código es inmutable una vez creado. Podés ajustar el porcentaje de descuento.'
                : 'Los códigos se guardan en mayúsculas, sin espacios y con 3 a 24 caracteres.'}
            </p>
          </div>
          <button
            type="button"
            className="bonsai-greenhouse-modal-close"
            onClick={onClose}
            aria-label="Cerrar formulario de cupón"
            disabled={saving}
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={onSubmit} noValidate className="bonsai-greenhouse-form">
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
              <label htmlFor="coupon-code">Código *</label>
              <input
                id="coupon-code"
                type="text"
                className="bonsai-greenhouse-input"
                placeholder="Ej.: PRIMAVERA15"
                value={form.code}
                onChange={(event) => setCode(event.target.value)}
                readOnly={Boolean(initial)}
                aria-readonly={initial ? true : undefined}
                aria-invalid={Boolean(errors.code)}
                aria-describedby={
                  errors.code
                    ? 'coupon-code-error'
                    : initial
                      ? 'coupon-code-help'
                      : undefined
                }
                autoComplete="off"
                spellCheck={false}
              />
              {errors.code ? (
                <p className="bonsai-greenhouse-field-error" id="coupon-code-error">
                  {errors.code}
                </p>
              ) : (
                initial && (
                  <p className="bonsai-greenhouse-field-hint" id="coupon-code-help">
                    Código original: {initial.code} (no se puede modificar).
                  </p>
                )
              )}
            </div>

            <div className="bonsai-greenhouse-field">
              <label htmlFor="coupon-value">Descuento (%) *</label>
              <input
                id="coupon-value"
                type="number"
                min={1}
                max={100}
                step={1}
                inputMode="numeric"
                className="bonsai-greenhouse-input"
                value={form.value}
                onChange={(event) => setValue(event.target.value)}
                aria-invalid={Boolean(errors.value)}
                aria-describedby={errors.value ? 'coupon-value-error' : 'coupon-value-help'}
              />
              {errors.value ? (
                <p className="bonsai-greenhouse-field-error" id="coupon-value-error">
                  {errors.value}
                </p>
              ) : (
                <p className="bonsai-greenhouse-field-hint" id="coupon-value-help">
                  Entero entre 1 y 100; se aplica sobre el subtotal de ítems válidos.
                </p>
              )}
            </div>

            {!initial && (
              <div className="bonsai-greenhouse-field is-full">
                <label className="bonsai-greenhouse-checkbox-row" htmlFor="coupon-active">
                  <input
                    id="coupon-active"
                    type="checkbox"
                    checked={form.active}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, active: event.target.checked }))
                    }
                  />
                  <span>Cupón activo desde su creación</span>
                </label>
                <p className="bonsai-greenhouse-field-hint">
                  Un cupón inactivo queda guardado pero el checkout lo rechaza.
                </p>
              </div>
            )}
          </div>

          <div className="bonsai-greenhouse-form-actions bonsai-greenhouse-modal-actions">
            <button type="submit" className="tf-btn primary" disabled={saving} aria-busy={saving}>
              {saving
                ? 'Guardando…'
                : initial
                  ? 'Guardar porcentaje'
                  : 'Crear cupón'}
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
