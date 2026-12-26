import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { AuthProvider } from './state/AuthContext';
import { CartProvider } from './state/CartContext';
import { FavoritesProvider } from './state/FavoritesContext';
import { StoreProvider } from './state/StoreContext';
import { ToastProvider } from './state/ToastContext';
import './styles/a11y.css';
import './styles/app.css';
import './styles/native.css';
import './styles/commerce.css';
import './styles/auth-admin.css';
import './styles/greenhouse.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('No se encontró el elemento #root');
}

document.body.classList.add('body', 'counter-scroll');

createRoot(container).render(
  <BrowserRouter>
    <ToastProvider>
      <StoreProvider>
        <AuthProvider>
          <CartProvider>
            <FavoritesProvider>
              <App />
            </FavoritesProvider>
          </CartProvider>
        </AuthProvider>
      </StoreProvider>
    </ToastProvider>
  </BrowserRouter>,
);
