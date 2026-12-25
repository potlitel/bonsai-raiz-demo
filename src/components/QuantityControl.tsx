import { useCallback, useEffect, useRef, useState } from 'react';

interface QuantityControlProps {
  value: number;
  min?: number;
  max: number;
  onChange: (qty: number) => void | Promise<void>;
  disabled?: boolean;
  label?: string;
  decreaseLabel?: string;
  increaseLabel?: string;
}

export function QuantityControl({
  value,
  min = 1,
  max,
  onChange,
  disabled = false,
  label = 'Cantidad',
  decreaseLabel = 'Disminuir cantidad',
  increaseLabel = 'Aumentar cantidad',
}: QuantityControlProps) {
  const [draft, setDraft] = useState(String(value));
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const apply = useCallback(
    async (next: number) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setDraft(String(value));
      try {
        await onChange(next);
      } catch {
        // Los errores de dominio ya se notifican mediante toast.
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [onChange, value],
  );

  const commitDraft = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed === '') {
      setDraft(String(value));
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < min) {
      setDraft(String(value));
      return;
    }
    if (parsed === value) {
      setDraft(String(value));
      return;
    }
    // Si supera el máximo se delega para que la validación de stock informe el error.
    void apply(parsed);
  }, [apply, draft, min, value]);

  const isDisabled = disabled || busy;
  const canDecrease = !isDisabled && value > min;
  const canIncrease = !isDisabled && value < max;

  return (
    <div className="bonsai-quantity" role="group" aria-label={label}>
      <button
        type="button"
        className="bonsai-quantity-btn"
        aria-label={decreaseLabel}
        disabled={!canDecrease}
        onClick={() => {
          void apply(value - 1);
        }}
      >
        <span className="icon icon-minus" aria-hidden="true" />
      </button>
      <input
        type="number"
        className="bonsai-quantity-input"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        aria-label={label}
        disabled={isDisabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.blur();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            setDraft(String(value));
            event.currentTarget.blur();
          }
        }}
      />
      <button
        type="button"
        className="bonsai-quantity-btn"
        aria-label={increaseLabel}
        disabled={!canIncrease}
        onClick={() => {
          void apply(value + 1);
        }}
      >
        <span className="icon icon-plus" aria-hidden="true" />
      </button>
    </div>
  );
}
