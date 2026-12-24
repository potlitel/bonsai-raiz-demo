import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { useStore } from '../state/StoreContext';

function preventNavigation(event: MouseEvent<HTMLAnchorElement>): void {
  event.preventDefault();
}

export function Header() {
  const { settings } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('mobile-menu-visible', menuOpen);
    return () => {
      document.body.classList.remove('mobile-menu-visible');
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="main-header fixed-header">
      <div className="header-lower">
        <div className="row">
          <div className="col-lg-12">
            <div className="inner-container d-flex justify-content-between align-items-center">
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
                      <li className="current">
                        <Link to="/">Inicio</Link>
                      </li>
                      <li>
                        <a href="#" onClick={preventNavigation}>
                          Catálogo
                        </a>
                      </li>
                      <li>
                        <a href="#" onClick={preventNavigation}>
                          Guías
                        </a>
                      </li>
                      <li>
                        <a href="#" onClick={preventNavigation}>
                          Nosotros
                        </a>
                      </li>
                      <li>
                        <a href="#" onClick={preventNavigation}>
                          Contacto
                        </a>
                      </li>
                    </ul>
                  </div>
                </nav>
              </div>
              <div className="header-account">
                <div className="register">
                  <ul className="d-flex">
                    <li>
                      <a href="#" onClick={preventNavigation}>
                        Entrar
                      </a>
                    </li>
                    <li>/</li>
                    <li>
                      <a href="#" onClick={preventNavigation}>
                        Registro
                      </a>
                    </li>
                  </ul>
                </div>
                <div className="flat-bt-top">
                  <a className="tf-btn primary" href="#" onClick={preventNavigation}>
                    Explorar
                  </a>
                </div>
              </div>
              <div
                className="mobile-nav-toggler mobile-button"
                role="button"
                tabIndex={0}
                aria-label="Abrir menú"
                aria-expanded={menuOpen}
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
      <div className="mobile-menu">
        <div className="menu-backdrop" onClick={closeMenu} />
        <nav className="menu-box" aria-label="Menú móvil">
          <div className="nav-logo">
            <Link to="/" className="bonsai-wordmark" onClick={closeMenu}>
              {settings.name}
            </Link>
          </div>
          <div className="bottom-canvas">
            <div className="login-box flex align-items-center">
              <a href="#" onClick={preventNavigation}>
                Entrar
              </a>
              <span>/</span>
              <a href="#" onClick={preventNavigation}>
                Registro
              </a>
            </div>
            <div className="menu-outer">
              <ul className="navigation clearfix">
                <li className="current">
                  <Link to="/" onClick={closeMenu}>
                    Inicio
                  </Link>
                </li>
                <li>
                  <a href="#" onClick={preventNavigation}>
                    Catálogo
                  </a>
                </li>
                <li>
                  <a href="#" onClick={preventNavigation}>
                    Guías
                  </a>
                </li>
                <li>
                  <a href="#" onClick={preventNavigation}>
                    Nosotros
                  </a>
                </li>
                <li>
                  <a href="#" onClick={preventNavigation}>
                    Contacto
                  </a>
                </li>
              </ul>
            </div>
            <div className="button-mobi-sell">
              <a className="tf-btn primary" href="#" onClick={preventNavigation}>
                Explorar
              </a>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
