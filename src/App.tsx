import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { LoadingState } from './components/PageStates';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StorefrontLayout } from './components/StorefrontLayout';

const CatalogPage = lazy(() =>
  import('./pages/CatalogPage').then((module) => ({ default: module.CatalogPage })),
);
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((module) => ({ default: module.ProductPage })),
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((module) => ({ default: module.CartPage })),
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })),
);
const OrderConfirmationPage = lazy(() =>
  import('./pages/OrderConfirmationPage').then((module) => ({
    default: module.OrderConfirmationPage,
  })),
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((module) => ({ default: module.AccountPage })),
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((module) => ({ default: module.AdminPage })),
);
const GuidesPage = lazy(() =>
  import('./pages/GuidesPage').then((module) => ({ default: module.GuidesPage })),
);
const GuideDetailPage = lazy(() =>
  import('./pages/GuideDetailPage').then((module) => ({ default: module.GuideDetailPage })),
);

function RouteFallback() {
  return (
    <section className="flat-section">
      <div className="container">
        <LoadingState message="Cargando página…" />
      </div>
    </section>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route index element={<HomePage />} />
        <Route
          path="catalogo"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CatalogPage />
            </Suspense>
          }
        />
        <Route
          path="producto/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ProductPage />
            </Suspense>
          }
        />
        <Route
          path="carrito"
          element={
            <Suspense fallback={<RouteFallback />}>
              <CartPage />
            </Suspense>
          }
        />
        <Route
          path="entrar"
          element={
            <Suspense fallback={<RouteFallback />}>
              <LoginPage />
            </Suspense>
          }
        />
        <Route
          path="checkout"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <CheckoutPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="pedido/:id"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <OrderConfirmationPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="cuenta"
          element={
            <ProtectedRoute>
              <Suspense fallback={<RouteFallback />}>
                <AccountPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute requireAdmin>
              <Suspense fallback={<RouteFallback />}>
                <AdminPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="guias"
          element={
            <Suspense fallback={<RouteFallback />}>
              <GuidesPage />
            </Suspense>
          }
        />
        <Route
          path="guias/:slug"
          element={
            <Suspense fallback={<RouteFallback />}>
              <GuideDetailPage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
