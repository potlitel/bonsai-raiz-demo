import { Route, Routes } from 'react-router';
import { StorefrontLayout } from './components/StorefrontLayout';
import { CatalogPlaceholderPage } from './pages/CatalogPlaceholderPage';
import { GuidesPlaceholderPage } from './pages/GuidesPlaceholderPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route index element={<HomePage />} />
        <Route path="catalogo" element={<CatalogPlaceholderPage />} />
        <Route path="guias" element={<GuidesPlaceholderPage />} />
        <Route path="guias/:slug" element={<GuidesPlaceholderPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
