import type { OrderStatus } from '../types';

export const ORDER_STATUSES: OrderStatus[] = [
  'pendiente',
  'confirmado',
  'enviado',
  'entregado',
  'cancelado',
];

interface OrderStatusSelectProps {
  status: OrderStatus;
  disabled?: boolean;
  onChange: (status: OrderStatus) => void;
}

export function OrderStatusSelect({ status, disabled, onChange }: OrderStatusSelectProps) {
  const terminal = status === 'cancelado';
  return (
    <select
      className="form-contact style-1 bonsai-order-status-select"
      value={status}
      disabled={disabled || terminal}
      aria-label={`Estado del pedido (actual: ${status})`}
      onChange={(event) => onChange(event.target.value as OrderStatus)}
    >
      {ORDER_STATUSES.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
