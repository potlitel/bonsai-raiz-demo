import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useBodyMenuClass, useScrolled } from '../hooks/useUi';
import { useCart } from '../state/CartContext';
import { useFavorites } from '../state/FavoritesContext';
import { useAuth } from '../state/AuthContext';
import { useStore } from '../state/StoreContext';

const NAV_ITEMS = [
  { label: 'Inicio', to: '/' },
  { label: 'Catálogo', to: '/catalogo' },
  { label: 'Guías', to: '/guias' },
  { label: 'Nosotros', to: '/#nosotros' },
  { label: 'Contacto', to: '/#contacto' },
];

function isNavActive(to: string, pathname: string, hash: string): boolean {
  const hashIndex = to.indexOf('#');
  if (hashIndex >= 0) {
    const path = to.slice(0, hashIndex) || '/';
    return pathname === path && hash === to.slice(hashIndex);
  }
  if (to === '/') return pathname === '/' && !hash;
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function Header() {
  const { settings } = useStore();
  const { count: cartCount } = useCart();
  const { count: favoritesCount } = useFavorites();
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRegionRef = useRef<HTMLDivElement>(null);
  const scrolled = useScrolled(0);

  const handleLogout = useCallback(async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  }, [logout, navigate]);

  useBodyMenuClass(menuOpen);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useFocusTrap(menuOpen, menuRegionRef, closeMenu);

  return (
    <header className={`main-header fixed-header${scrolled ? ' is-fixed' : ''}`}>
      <div className="header-lower">
        <div className="row">
          <div className="col-lg-12">
            <div className="inner-container bonsai-header-inner d-flex justify-content-between align-items-center">
              <div className="logo-box">
                <div className="logo">
                  <Link to="/" className="bonsai-wordmark" onClick={closeMenu}>
                    {settings.name}
                  </Link>
                </div>
              </div>
              <div className="nav-outer">
                <nav className="main-menu show navbar-expand-md" aria-label="Navegación principal">
                  <div className="navbar-collapse collapse clearfix" id="navbarSupportedContent">
                    <ul className="navigation clearfix">
                      {NAV_ITEMS.map((item) => (
                        <li
                          key={item.label}
                          className={
                            isNavActive(item.to, location.pathname, location.hash)
                              ? 'current'
                              : undefined
                          }
                        >
                          <Link to={item.to}>{item.label}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </nav>
              </div>
              <div className="bonsai-header-actions">
                <span
                  className="bonsai-header-action bonsai-header-favorite"
                  title={`Favoritos guardados: ${favoritesCount}`}
                >
                  <span className="icon icon-heart" aria-hidden="true" />
                  <span className="visually-hidden">
                    Favoritos guardados: {favoritesCount}
                  </span>
                  {favoritesCount > 0 && (
                    <span className="bonsai-header-badge" aria-hidden="true">
                      {favoritesCount}
                    </span>
                  )}
                </span>
                <Link
                  to="/carrito"
                  className="bonsai-header-action"
                  aria-label={`Carrito de compras: ${cartCount} ${cartCount === 1 ? 'unidad' : 'unidades'}`}
                  title="Ver carrito"
                  onClick={closeMenu}
                >
                  <span className="icon icon-buy-home" aria-hidden="true" />
                  {cartCount > 0 && (
                    <span className="bonsai-header-badge" aria-hidden="true">
                      {cartCount}
                    </span>
                  )}
                </Link>
              </div>
              <div className="header-account">
                <div className="register">
                  {user ? (
                    <ul className="d-flex">
                      <li>
                        <Link to="/cuenta" onClick={closeMenu} title="Mi cuenta">
                          {user.name}
                        </Link>
                      </li>
                      {user.role === 'admin' && (
                        <>
                          <li>/</li>
                          <li>
                            <Link
                              to="/admin"
                              onClick={closeMenu}
                              className={`bonsai-greenhouse-header-link${
                                location.pathname === '/admin' ||
                                location.pathname.startsWith('/admin/')
                                  ? ' is-active'
                                  : ''
                              }`}
                              aria-current={
                                location.pathname === '/admin' ||
                                location.pathname.startsWith('/admin/')
                                  ? 'page'
                                  : undefined
                              }
                            >
                              Invernadero
                            </Link>
                          </li>
                        </>
                      )}
                      <li>/</li>
                      <li>
                        <button type="button" className="bonsai-header-logout" onClick={handleLogout}>
                          Salir
                        </button>
                      </li>
                    </ul>
                  ) : (
                    <ul className="d-flex">
                      <li>
                        <Link to="/entrar" onClick={closeMenu}>
                          Entrar
                        </Link>
                      </li>
                      <li>/</li>
                      <li>
                        <Link to="/entrar?tab=registro" onClick={closeMenu}>
                          Registro
                        </Link>
                      </li>
                    </ul>
                  )}
                </div>
                <div className="flat-bt-top">
                  <Link className="tf-btn primary" to="/catalogo">
                    Explorar
                  </Link>
                </div>
              </div>
              <div
                className="mobile-nav-toggler mobile-button"
                role="button"
                tabIndex={0}
                aria-label="Abrir menú"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu-panel"
                onClick={() => setMenuOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setMenuOpen(true);
                  }
                }}
              >
                <span />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div ref={menuRegionRef}>
        <div
          className="close-btn"
          role="button"
          tabIndex={0}
          aria-label="Cerrar menú"
          onClick={closeMenu}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
              event.preventDefault();
              closeMenu();
            }
          }}
        >
          <span className="icon flaticon-cancel-1" aria-hidden="true" />
        </div>
        <div
          className="mobile-menu"
          id="mobile-menu-panel"
          aria-hidden={!menuOpen}
        >
          <div className="menu-backdrop" onClick={closeMenu} />
          <nav className="menu-box" aria-label="Menú móvil">
          <div className="nav-logo">
            <Link
              to="/"
              className="bonsai-wordmark"
              onClick={closeMenu}
              data-autofocus
            >
              {settings.name}
            </Link>
          </div>
          <div className="bottom-canvas">
            <div className="login-box flex align-items-center">
              {user ? (
                <>
                  <Link to="/cuenta" onClick={closeMenu}>
                    {user.name}
                  </Link>
                  {user.role === 'admin' && (
                    <>
                      <span>/</span>
                      <Link
                        to="/admin"
                        onClick={closeMenu}
                        className={`bonsai-greenhouse-header-link${
                          location.pathname === '/admin' ||
                          location.pathname.startsWith('/admin/')
                            ? ' is-active'
                            : ''
                        }`}
                        aria-current={
                          location.pathname === '/admin' ||
                          location.pathname.startsWith('/admin/')
                            ? 'page'
                            : undefined
                        }
                      >
                        Invernadero
                      </Link>
                    </>
                  )}
                  <span>/</span>
                  <button type="button" className="bonsai-header-logout" onClick={handleLogout}>
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link to="/entrar" onClick={closeMenu}>
                    Entrar
                  </Link>
                  <span>/</span>
                  <Link to="/entrar?tab=registro" onClick={closeMenu}>
                    Registro
                  </Link>
                </>
              )}
            </div>
            <div className="menu-outer">
              <ul className="navigation clearfix">
                {NAV_ITEMS.map((item) => (
                  <li
                    key={item.label}
                    className={
                      isNavActive(item.to, location.pathname, location.hash)
                        ? 'current'
                        : undefined
                    }
                  >
                    <Link to={item.to} onClick={closeMenu}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="button-mobi-sell">
              <Link className="tf-btn primary" to="/catalogo" onClick={closeMenu}>
                Explorar
              </Link>
            </div>
          </div>
          </nav>
        </div>
      </div>

    </header>
  );
}
