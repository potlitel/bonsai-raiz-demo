import type { Article, CouponRecord, OrderRecord, Product } from '../types';
import { formatUsd } from './format';

export type GreenhouseSectionId =
  | 'resumen'
  | 'productos'
  | 'categorias'
  | 'guias'
  | 'contenido'
  | 'cupones'
  | 'pedidos'
  | 'datos';

export interface GreenhouseSectionDefinition {
  id: GreenhouseSectionId;
  label: string;
}

export const GREENHOUSE_SECTIONS: GreenhouseSectionDefinition[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'productos', label: 'Productos' },
  { id: 'categorias', label: 'Categorías' },
  { id: 'guias', label: 'Guías' },
  { id: 'contenido', label: 'Contenido' },
  { id: 'cupones', label: 'Cupones' },
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'datos', label: 'Datos' },
];

const SECTION_IDS = new Set<string>(GREENHOUSE_SECTIONS.map((section) => section.id));

export function parseGreenhouseSection(value: string | null | undefined): GreenhouseSectionId {
  if (value && SECTION_IDS.has(value)) return value as GreenhouseSectionId;
  return 'resumen';
}

export type GreenhouseAction = 'nuevo-producto' | 'nueva-guia' | 'nueva-categoria';

export const GREENHOUSE_ACTIONS: GreenhouseAction[] = [
  'nuevo-producto',
  'nueva-guia',
  'nueva-categoria',
];

export const GREENHOUSE_ACTION_SECTIONS: Record<GreenhouseAction, GreenhouseSectionId> = {
  'nuevo-producto': 'productos',
  'nueva-guia': 'guias',
  'nueva-categoria': 'categorias',
};

const ACTION_SET = new Set<string>(GREENHOUSE_ACTIONS);

export function parseGreenhouseAction(
  value: string | null | undefined,
): GreenhouseAction | null {
  if (value && ACTION_SET.has(value)) return value as GreenhouseAction;
  return null;
}

export interface GreenhouseKpis {
  pendingOrders: number;
  revenueCents: number;
  publishedProducts: number;
  totalProducts: number;
  lowStockProducts: number;
  publishedArticles: number;
  totalArticles: number;
  activeCoupons: number;
  totalCoupons: number;
}

export interface GreenhouseKpiInput {
  products: Product[];
  articles: Article[];
  orders: OrderRecord[];
  coupons: CouponRecord[];
}

/**
 * Calcula los seis indicadores de salud de la tienda con datos reales:
 * pedidos por atender (`pendiente` + `confirmado`), ingresos sin cancelados,
 * publicados sobre total de productos, stock bajo publicado (≤ 2), guías
 * publicadas sobre total y cupones activos sobre total.
 */
export function computeGreenhouseKpis(input: GreenhouseKpiInput): GreenhouseKpis {
  const { products, articles, orders, coupons } = input;
  const published = products.filter((product) => product.status === 'publicado');
  const pendingOrders = orders.filter(
    (order) => order.status === 'pendiente' || order.status === 'confirmado',
  ).length;
  const revenueCents = orders.reduce(
    (total, order) => (order.status === 'cancelado' ? total : total + order.totalCents),
    0,
  );
  return {
    pendingOrders,
    revenueCents,
    publishedProducts: published.length,
    totalProducts: products.length,
    lowStockProducts: published.filter((product) => product.stock <= 2).length,
    publishedArticles: articles.filter((article) => article.status === 'publicado').length,
    totalArticles: articles.length,
    activeCoupons: coupons.filter((coupon) => coupon.active).length,
    totalCoupons: coupons.length,
  };
}

export interface GreenhouseKpiCard {
  id:
    | 'pedidos-por-atender'
    | 'ingresos'
    | 'productos-publicados'
    | 'stock-bajo'
    | 'guias-publicadas'
    | 'cupones-activos';
  label: string;
  value: string;
  detail: string;
  icon: string;
}

export function greenhouseKpiCards(kpis: GreenhouseKpis): GreenhouseKpiCard[] {
  return [
    {
      id: 'pedidos-por-atender',
      label: 'Pedidos por atender',
      value: String(kpis.pendingOrders),
      detail: 'Pendientes y confirmados',
      icon: 'icon-package',
    },
    {
      id: 'ingresos',
      label: 'Ingresos',
      value: formatUsd(kpis.revenueCents),
      detail: 'Pedidos no cancelados',
      icon: 'icon-buy-home',
    },
    {
      id: 'productos-publicados',
      label: 'Productos publicados',
      value: `${kpis.publishedProducts} / ${kpis.totalProducts}`,
      detail: `${kpis.publishedProducts} de ${kpis.totalProducts} productos`,
      icon: 'icon-farm',
    },
    {
      id: 'stock-bajo',
      label: 'Stock bajo',
      value: String(kpis.lowStockProducts),
      detail: 'Productos publicados con stock ≤ 2',
      icon: 'icon-guarantee',
    },
    {
      id: 'guias-publicadas',
      label: 'Guías publicadas',
      value: `${kpis.publishedArticles} / ${kpis.totalArticles}`,
      detail: `${kpis.publishedArticles} de ${kpis.totalArticles} guías`,
      icon: 'icon-bookmark',
    },
    {
      id: 'cupones-activos',
      label: 'Cupones activos',
      value: `${kpis.activeCoupons} / ${kpis.totalCoupons}`,
      detail: `${kpis.activeCoupons} de ${kpis.totalCoupons} cupones activos`,
      icon: 'icon-sale-home',
    },
  ];
}

export function greenhouseAdminLink(section: GreenhouseSectionId): string {
  return `/admin?seccion=${section}`;
}
