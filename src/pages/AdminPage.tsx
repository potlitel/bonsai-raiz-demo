import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExportImportPanel } from '../components/ExportImportPanel';
import { Modal } from '../components/Modal';
import { OrderStatusSelect } from '../components/OrderStatusSelect';
import { ProductForm } from '../components/ProductForm';
import { adminRepository } from '../db/adminRepository';
import { ordersRepository } from '../db/ordersRepository';
import { formatDate, formatUsd } from '../lib/format';
import { productImage } from '../lib/product';
import type { OrderRecord, OrderStatus, Product } from '../types';
import { commerceErrorMessage } from '../state/commerceError';
import { useCart } from '../state/CartContext';
import { useFavorites } from '../state/FavoritesContext';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';

type Tab = 'productos' | 'pedidos' | 'datos';

export function AdminPage() {
  const { settings, db, status, products, categories, retry } = useStore();
  const { refresh: refreshCart } = useCart();
  const { refresh: refreshFavorites } = useFavorites();
  const { toast } = useToast();

  const [tab, setTab] = useState<Tab>('productos');
  const [formProduct, setFormProduct] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [changingOrderId, setChangingOrderId] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Admin — ${settings.name}`;
  }, [settings.name]);

  const loadOrders = useCallback(async () => {
    if (!db) return;
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const loaded = await ordersRepository.listAll(db);
      setOrders(loaded);
    } catch (error) {
      setOrdersError(commerceErrorMessage(error, 'No se pudieron cargar los pedidos.'));
    } finally {
      setOrdersLoading(false);
    }
  }, [db]);

  useEffect(() => {
    if (status === 'ready') void loadOrders();
  }, [status, loadOrders]);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const reloadStorefront = useCallback(async () => {
    retry();
    await refreshCart();
    await refreshFavorites();
  }, [retry, refreshCart, refreshFavorites]);

  const handleSaveProduct = useCallback(
    async (product: Product) => {
      if (!db) throw new Error('El almacenamiento local aún no está listo. Intenta nuevamente.');
      const saved = await adminRepository.saveProduct(db, product);
      await reloadStorefront();
      toast.success(`Producto “${saved.name}” guardado.`);
    },
    [db, reloadStorefront, toast],
  );

  const handleDelete = useCallback(async () => {
    if (!db || !deleting) return;
    setDeleteBusy(true);
    try {
      await adminRepository.deleteProduct(db, deleting.id);
      setDeleting(null);
      await reloadStorefront();
      toast.success(`Producto “${deleting.name}” eliminado.`);
    } catch (error) {
      toast.error(commerceErrorMessage(error, 'No se pudo eliminar el producto.'));
    } finally {
      setDeleteBusy(false);
    }
  }, [db, deleting, reloadStorefront, toast]);

  const handleOrderStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      if (!db) return;
      setChangingOrderId(orderId);
      try {
        const updated = await ordersRepository.setStatus(db, orderId, nextStatus);
        setOrders((previous) =>
          previous.map((order) => (order.id === orderId ? updated : order)),
        );
        toast.success(
          nextStatus === 'cancelado'
            ? `Pedido ${orderId} cancelado. El stock fue repuesto.`
            : `Pedido ${orderId} marcado como ${nextStatus}.`,
        );
      } catch (error) {
        toast.error(commerceErrorMessage(error, 'No se pudo cambiar el estado del pedido.'));
      } finally {
        setChangingOrderId(null);
      }
    },
    [db, toast],
  );

  const tabs: { id: Tab; label: string }[] = [
    { id: 'productos', label: 'Productos' },
    { id: 'pedidos', label: 'Pedidos' },
    { id: 'datos', label: 'Datos' },
  ];

  return (
    <section className="flat-section bonsai-admin-page">
      <div className="container">
        <div className="text-center bonsai-admin-header">
          <div className="text-subtitle text-primary">Administración</div>
          <h1 className="mt-4">Panel de administración</h1>
        </div>

        <p className="bonsai-demo-notice bonsai-admin-notice" role="note">
          Administración local de demostración: los cambios se guardan solo en este navegador
          (IndexedDB), sin servidor.
        </p>

        <div className="bonsai-auth-tabs bonsai-admin-tabs" role="tablist" aria-label="Secciones del admin">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`bonsai-auth-tab${tab === item.id ? ' is-active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'productos' && (
          <div className="bonsai-admin-section">
            <div className="bonsai-admin-section-head">
              <h2 className="h5 fw-7">Productos ({products.length})</h2>
              <button
                type="button"
                className="tf-btn primary"
                onClick={() => {
                  setFormProduct(null);
                  setFormOpen(true);
                }}
              >
                Nuevo producto
              </button>
            </div>
            <div className="bonsai-admin-table-wrap">
              <table className="bonsai-admin-table">
                <thead>
                  <tr>
                    <th scope="col">Producto</th>
                    <th scope="col">Categoría</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Destacado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <span className="bonsai-admin-product-cell">
                          <img src={productImage(product)} alt="" width={48} height={48} loading="lazy" />
                          <span>
                            <strong>{product.name}</strong>
                            <span className="caption-1 text-variant-1">/{product.slug}</span>
                          </span>
                        </span>
                      </td>
                      <td>{categoryById.get(product.categoryId)?.name ?? '—'}</td>
                      <td>{formatUsd(product.priceCents)}</td>
                      <td>{product.stock}</td>
                      <td>{product.featured === 1 ? 'Sí' : 'No'}</td>
                      <td>
                        <div className="bonsai-admin-row-actions">
                          <button
                            type="button"
                            className="tf-btn secondary"
                            onClick={() => {
                              setFormProduct(product);
                              setFormOpen(true);
                            }}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="tf-btn secondary"
                            onClick={() => setDeleting(product)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'pedidos' && (
          <div className="bonsai-admin-section">
            <h2 className="h5 fw-7">Pedidos ({orders.length})</h2>
            {ordersLoading && (
              <p className="mt-12 text-variant-1" role="status">
                Cargando pedidos…
              </p>
            )}
            {ordersError && (
              <p className="bonsai-field-error bonsai-form-error mt-12" role="alert">
                {ordersError}
              </p>
            )}
            {!ordersLoading && !ordersError && orders.length === 0 && (
              <div className="bonsai-empty-state mt-16" role="status">
                <p className="fw-5">Todavía no hay pedidos.</p>
                <p className="text-variant-1 mt-8">
                  Cuando un cliente confirme el checkout, el pedido aparecerá acá.
                </p>
              </div>
            )}
            {!ordersLoading && orders.length > 0 && (
              <div className="bonsai-admin-table-wrap mt-16">
                <table className="bonsai-admin-table">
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
                          <span className="caption-1 text-variant-1 d-block">
                            {order.customerEmail}
                          </span>
                        </td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>
                          {order.items.map((item) => `${item.qty} × ${item.name}`).join(', ')}
                        </td>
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
            <p className="caption-1 text-variant-1 mt-16">
              Cancelar un pedido repone el stock de los productos que aún existen. Un pedido
              cancelado no puede volver a otro estado.
            </p>
          </div>
        )}

        {tab === 'datos' && <ExportImportPanel />}
      </div>

      <ProductForm
        open={formOpen}
        initial={formProduct}
        categories={categories}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveProduct}
      />

      <Modal
        open={deleting !== null}
        id="adminDeleteModal"
        titleId="adminDeleteModalTitle"
        onClose={() => setDeleting(null)}
      >
        <div className="flat-account bg-surface bonsai-admin-confirm">
          <h3 className="title text-center" id="adminDeleteModalTitle">
            Eliminar producto
          </h3>
          <p className="mt-16 text-variant-1 text-center">
            Se eliminará <strong className="text-black">“{deleting?.name}”</strong> del
            catálogo y de carritos/favoritos. Los pedidos existentes conservan su detalle.
          </p>
          <div className="bonsai-admin-form-actions mt-20 justify-content-center">
            <button
              type="button"
              className="tf-btn primary"
              onClick={() => void handleDelete()}
              disabled={deleteBusy}
              aria-busy={deleteBusy}
            >
              {deleteBusy ? 'Eliminando…' : 'Sí, eliminar'}
            </button>
            <button
              type="button"
              className="tf-btn secondary"
              onClick={() => setDeleting(null)}
              disabled={deleteBusy}
            >
              Cancelar
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
