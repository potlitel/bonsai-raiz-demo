import { useCallback, useEffect, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { useBodyMenuClass, useScrolled } from '../hooks/useUi';
import { useCart } from '../state/CartContext';
import { useFavorites } from '../state/FavoritesContext';
import { useStore } from '../state/StoreContext';
import { Modal } from './Modal';

const NAV_ITEMS = [
  { label: 'Inicio', to: '/' },
  { label: 'Catálogo', to: '/catalogo' },
  { label: 'Guías', to: '/guias' },
  { label: 'Nosotros', to: '/#nosotros' },
  { label: 'Contacto', to: '/#contacto' },
];

type ModalKind = 'login' | 'register' | null;

function preventSubmit(event: FormEvent<HTMLFormElement>): void {
  event.preventDefault();
}

export function Header() {
  const { settings } = useStore();
  const { count: cartCount } = useCart();
  const { count: favoritesCount } = useFavorites();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<ModalKind>(null);
  const scrolled = useScrolled(0);

  useBodyMenuClass(menuOpen);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeModal = useCallback(() => setModal(null), []);
  const openLogin = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMenuOpen(false);
    setModal('login');
  }, []);
  const openRegister = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setMenuOpen(false);
    setModal('register');
  }, []);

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
                        <li key={item.label} className={item.to === '/' ? 'current' : undefined}>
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
                  <ul className="d-flex">
                    <li>
                      <a href="#modalLogin" onClick={openLogin}>
                        Entrar
                      </a>
                    </li>
                    <li>/</li>
                    <li>
                      <a href="#modalRegister" onClick={openRegister}>
                        Registro
                      </a>
                    </li>
                  </ul>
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
        <span className="icon flaticon-cancel-1" />
      </div>
      <div className="mobile-menu" id="mobile-menu-panel">
        <div className="menu-backdrop" onClick={closeMenu} />
        <nav className="menu-box" aria-label="Menú móvil">
          <div className="nav-logo">
            <Link to="/" className="bonsai-wordmark" onClick={closeMenu}>
              {settings.name}
            </Link>
          </div>
          <div className="bottom-canvas">
            <div className="login-box flex align-items-center">
              <a href="#modalLogin" onClick={openLogin}>
                Entrar
              </a>
              <span>/</span>
              <a href="#modalRegister" onClick={openRegister}>
                Registro
              </a>
            </div>
            <div className="menu-outer">
              <ul className="navigation clearfix">
                {NAV_ITEMS.map((item) => (
                  <li key={item.label} className={item.to === '/' ? 'current' : undefined}>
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

      <Modal open={modal === 'login'} id="modalLogin" titleId="modalLoginTitle" onClose={closeModal}>
        <div className="flat-account bg-surface">
          <h3 className="title text-center" id="modalLoginTitle">
            Iniciar sesión
          </h3>
          <span
            className="close-modal icon-close2"
            role="button"
            tabIndex={0}
            aria-label="Cerrar"
            onClick={closeModal}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
                event.preventDefault();
                closeModal();
              }
            }}
          />
          <form onSubmit={preventSubmit} noValidate>
            <fieldset className="box-fieldset">
              <label htmlFor="login-name">
                Nombre o correo<span>*</span>:
              </label>
              <input
                id="login-name"
                name="name"
                type="text"
                autoComplete="username"
                className="form-contact style-1"
                placeholder="tu@correo.demo"
              />
            </fieldset>
            <div className="box-fieldset">
              <label htmlFor="login-pass">
                Contraseña<span>*</span>:
              </label>
              <div className="box-password">
                <input
                  id="login-pass"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  className="form-contact style-1 password-field"
                  placeholder="Contraseña"
                />
              </div>
            </div>
            <button type="submit" className="tf-btn primary w-100">
              Entrar
            </button>
            <p className="mt-12 text-variant-1 text-center noti">
              El inicio de sesión completo llega en la Fase 3.
            </p>
            <div className="mt-12 text-variant-1 text-center noti">
              ¿Aún no tienes cuenta?{' '}
              <a
                href="#modalRegister"
                className="text-black fw-5"
                onClick={(event) => {
                  event.preventDefault();
                  setModal('register');
                }}
              >
                Regístrate
              </a>
            </div>
          </form>
        </div>
      </Modal>

      <Modal
        open={modal === 'register'}
        id="modalRegister"
        titleId="modalRegisterTitle"
        onClose={closeModal}
      >
        <div className="flat-account bg-surface">
          <h3 className="title text-center" id="modalRegisterTitle">
            Registro
          </h3>
          <span
            className="close-modal icon-close2"
            role="button"
            tabIndex={0}
            aria-label="Cerrar"
            onClick={closeModal}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
                event.preventDefault();
                closeModal();
              }
            }}
          />
          <form onSubmit={preventSubmit} noValidate>
            <fieldset className="box-fieldset">
              <label htmlFor="register-name">
                Nombre o correo<span>*</span>:
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="username"
                className="form-contact style-1"
                placeholder="tu@correo.demo"
              />
            </fieldset>
            <fieldset className="box-fieldset">
              <label htmlFor="register-pass">
                Contraseña<span>*</span>:
              </label>
              <div className="box-password">
                <input
                  id="register-pass"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  className="form-contact style-1 password-field"
                  placeholder="Contraseña"
                />
              </div>
            </fieldset>
            <div className="box-fieldset">
              <label htmlFor="register-confirm">
                Repite la contraseña<span>*</span>:
              </label>
              <div className="box-password">
                <input
                  id="register-confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  className="form-contact style-1 password-field2"
                  placeholder="Contraseña"
                />
              </div>
            </div>
            <fieldset className="d-flex align-items-center gap-6">
              <input type="checkbox" className="tf-checkbox style-2" id="cb-register-terms" />
              <label htmlFor="cb-register-terms" className="caption-1 text-variant-1">
                Acepto los <span className="fw-5 text-black">términos de uso</span>
              </label>
            </fieldset>
            <button type="submit" className="tf-btn primary w-100">
              Registrarse
            </button>
            <p className="mt-12 text-variant-1 text-center noti">
              El registro completo llega en la Fase 3.
            </p>
            <div className="mt-12 text-variant-1 text-center noti">
              ¿Ya tienes cuenta?{' '}
              <a
                href="#modalLogin"
                className="text-black fw-5"
                onClick={(event) => {
                  event.preventDefault();
                  setModal('login');
                }}
              >
                Inicia sesión
              </a>
            </div>
          </form>
        </div>
      </Modal>
    </header>
  );
}
