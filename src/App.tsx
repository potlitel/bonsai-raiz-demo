import { Route, Routes } from 'react-router';
import { CartPage } from './pages/CartPage';
import { CatalogPage } from './pages/CatalogPage';
import { GuidesPlaceholderPage } from './pages/GuidesPlaceholderPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProductPage } from './pages/ProductPage';
import { StorefrontLayout } from './components/StorefrontLayout';

export default function App() {
  return (
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route index element={<HomePage />} />
        <Route path="catalogo" element={<CatalogPage />} />
        <Route path="producto/:slug" element={<ProductPage />} />
        <Route path="carrito" element={<CartPage />} />
        <Route path="guias" element={<GuidesPlaceholderPage />} />
        <Route path="guias/:slug" element={<GuidesPlaceholderPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
