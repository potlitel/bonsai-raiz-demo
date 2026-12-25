import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { CartProvider } from './state/CartContext';
import { FavoritesProvider } from './state/FavoritesContext';
import { StoreProvider } from './state/StoreContext';
import { ToastProvider } from './state/ToastContext';
import './styles/app.css';
import './styles/native.css';
import './styles/commerce.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('No se encontró el elemento #root');
}

document.body.classList.add('body', 'counter-scroll');

createRoot(container).render(
  <BrowserRouter>
    <ToastProvider>
      <StoreProvider>
        <CartProvider>
          <FavoritesProvider>
            <App />
          </FavoritesProvider>
        </CartProvider>
      </StoreProvider>
    </ToastProvider>
  </BrowserRouter>,
);
