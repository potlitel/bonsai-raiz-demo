import { useEffect } from 'react';
import { Route, Routes } from 'react-router';
import { StorefrontLayout } from './components/StorefrontLayout';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { useStore } from './state/StoreContext';

export default function App() {
  const { settings } = useStore();

  useEffect(() => {
    document.title = `${settings.name} — Bonsáis`;
  }, [settings.name]);

  return (
    <Routes>
      <Route element={<StorefrontLayout />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
