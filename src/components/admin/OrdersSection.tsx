import { useCallback, useState } from 'react';
import { ordersRepository } from '../../db/ordersRepository';
import { formatDate, formatUsd } from '../../lib/format';
import type { OrderRecord, OrderStatus } from '../../types';
import { commerceErrorMessage } from '../../state/commerceError';
import { useStore } from '../../state/StoreContext';
import { useToast } from '../../state/ToastContext';
import { OrderStatusSelect } from '../OrderStatusSelect';

interface OrdersSectionProps {
  orders: OrderRecord[];
  onRefresh: () => Promise<void>;
}

export function OrdersSection({ orders, onRefresh }: OrdersSectionProps) {
  const { db } = useStore();
  const { toast } = useToast();
  const [changingOrderId, setChangingOrderId] = useState<string | null>(null);

  const handleOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      if (!db) {
        toast.error('El almacenamiento local aún no está listo. Intenta nuevamente.');
        return;
      }
      setChangingOrderId(orderId);
      try {
        await ordersRepository.setStatus(db, orderId, nextStatus);
        toast.success(
          nextStatus === 'cancelado'
            ? `Pedido ${orderId} cancelado. El stock fue repuesto.`
            : `Pedido ${orderId} marcado como ${nextStatus}.`,
        );
        await onRefresh();
      } catch (error) {
        toast.error(commerceErrorMessage(error, 'No se pudo cambiar el estado del pedido.'));
      } finally {
        setChangingOrderId(null);
      }
    },
    [db, toast, onRefresh],
  );

  return (
    <section className="bonsai-greenhouse-section" aria-labelledby="greenhouse-orders-title">
      <div className="bonsai-greenhouse-section-head">
        <div>
          <p className="bonsai-greenhouse-card-eyebrow">Ventas</p>
          <h2 id="greenhouse-orders-title" className="bonsai-greenhouse-section-title">
            Pedidos ({orders.length})
          </h2>
          <p className="bonsai-greenhouse-section-lead">
            Revisá el detalle de cada pedido y actualizá su estado. Cancelar repone el stock de
            los productos que aún existen y es un estado terminal.
          </p>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bonsai-greenhouse-empty" role="status">
          <span className="icon icon-package" aria-hidden="true" />
          <p className="fw-5">Todavía no hay pedidos.</p>
          <p className="bonsai-greenhouse-muted mt-8">
            Cuando un cliente confirme el checkout, el pedido aparecerá acá.
          </p>
        </div>
      ) : (
        <div className="bonsai-greenhouse-table-wrap">
          <table className="bonsai-greenhouse-table">
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Cliente</th>
                <th scope="col">Fecha</th>
                <th scope="col">Ítems</th>
                <th scope="col">Total</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="fw-5">{order.id}</td>
                  <td>
                    {order.customerName}
                    <span className="bonsai-greenhouse-cell-sub">{order.customerEmail}</span>
                  </td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>{order.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}</td>
                  <td>{formatUsd(order.totalCents)}</td>
                  <td>
                    <OrderStatusSelect
                      status={order.status}
                      disabled={changingOrderId === order.id}
                      onChange={(next) => void handleOrderStatus(order.id, next)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
