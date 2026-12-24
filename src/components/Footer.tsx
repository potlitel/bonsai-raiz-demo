import { useState, type FormEvent, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { useStore } from '../state/StoreContext';

function preventNavigation(event: MouseEvent<HTMLAnchorElement>): void {
  event.preventDefault();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Footer() {
  const { settings, content } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');

  const contact = content?.contact;
  const description =
    contact?.description ??
    'Bonsáis cultivados con calma, enviados con cuidado. Demo local de una tienda de bonsáis: todos los datos viven en tu navegador.';
  const address = contact?.address ?? 'Vivero demo · Envíos a todo el país';
  const phone = contact?.phone ?? '+1 (555) 010-2026';
  const emailContact = contact?.email ?? 'hola@bonsaiyraiz.demo';

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setStatus('error');
      return;
    }
    setStatus('ok');
    setEmail('');
  };

  return (
    <footer className="footer" id="contacto">
      <div className="top-footer">
        <div className="container">
          <div className="content-footer-top">
            <div className="footer-logo">
              <span className="bonsai-wordmark">{settings.name}</span>
            </div>
            <div className="wd-social">
              <span>Seguinos:</span>
              <ul className="list-social d-flex align-items-center">
                <li>
                  <a href="#" className="box-icon w-40 social" aria-label="Facebook" onClick={preventNavigation}>
                    <i className="icon icon-facebook" />
                  </a>
                </li>
                <li>
                  <a href="#" className="box-icon w-40 social" aria-label="LinkedIn" onClick={preventNavigation}>
                    <i className="icon icon-linkedin" />
                  </a>
                </li>
                <li>
                  <a href="#" className="box-icon w-40 social" aria-label="Pinterest" onClick={preventNavigation}>
                    <i className="icon icon-pinterest" />
                  </a>
                </li>
                <li>
                  <a href="#" className="box-icon w-40 social" aria-label="Instagram" onClick={preventNavigation}>
                    <i className="icon icon-instagram" />
                  </a>
                </li>
                <li>
                  <a href="#" className="box-icon w-40 social" aria-label="YouTube" onClick={preventNavigation}>
                    <i className="icon icon-youtube" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <div className="inner-footer">
        <div className="container">
          <div className="row">
            <div className="col-lg-4 col-md-6">
              <div className="footer-cl-1">
                <p className="text-variant-2">{description}</p>
                <ul className="mt-12">
                  <li className="mt-12 d-flex align-items-center gap-8">
                    <i className="icon icon-mapPinLine fs-20 text-variant-2" />
                    <p className="text-white">{address}</p>
                  </li>
                  <li className="mt-12 d-flex align-items-center gap-8">
                    <i className="icon icon-phone2 fs-20 text-variant-2" />
                    <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="text-white caption-1">
                      {phone}
                    </a>
                  </li>
                  <li className="mt-12 d-flex align-items-center gap-8">
                    <i className="icon icon-mail fs-20 text-variant-2" />
                    <a href={`mailto:${emailContact}`} className="text-white caption-1">
                      {emailContact}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
            <div className="col-lg-2 col-md-6 col-6">
              <div className="footer-cl-2">
                <div className="fw-7 text-white">Explora</div>
                <ul className="mt-10 navigation-menu-footer">
                  <li>
                    <Link to="/" className="caption-1 text-variant-2">
                      Inicio
                    </Link>
                  </li>
                  <li>
                    <Link to="/catalogo" className="caption-1 text-variant-2">
                      Catálogo
                    </Link>
                  </li>
                  <li>
                    <Link to="/guias" className="caption-1 text-variant-2">
                      Guías
                    </Link>
                  </li>
                  <li>
                    <Link to="/#contacto" className="caption-1 text-variant-2">
                      Contacto
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className="col-lg-2 col-md-4 col-6">
              <div className="footer-cl-3">
                <div className="fw-7 text-white">Ayuda</div>
                <ul className="mt-10 navigation-menu-footer">
                  <li>
                    <Link to="/guias" className="caption-1 text-variant-2">
                      Guías de cuidado
                    </Link>
                  </li>
                  <li>
                    <Link to="/#nosotros" className="caption-1 text-variant-2">
                      Nuestro equipo
                    </Link>
                  </li>
                  <li>
                    <Link to="/catalogo" className="caption-1 text-variant-2">
                      Bonsáis destacados
                    </Link>
                  </li>
                  <li>
                    <Link to="/#contacto" className="caption-1 text-variant-2">
                      Asesoría
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
            <div className="col-lg-4 col-md-6">
              <div className="footer-cl-4">
                <div className="fw-7 text-white">Newsletter</div>
                <p className="mt-12 text-variant-2">
                  Una dosis mensual de cuidados, inspiración y nuevos ejemplares.
                </p>
                <form className="mt-12" id="subscribe-form" onSubmit={handleSubscribe} noValidate>
                  <div id="subscribe-content">
                    <span className="icon-left icon-mail" />
                    <input
                      type="email"
                      name="email"
                      id="subscribe-email"
                      placeholder="Tu correo electrónico"
                      aria-label="Correo electrónico para el newsletter"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (status !== 'idle') setStatus('idle');
                      }}
                    />
                    <button
                      type="submit"
                      id="subscribe-button"
                      className="button-subscribe"
                      aria-label="Suscribirse al newsletter"
                    >
                      <i className="icon icon-send" />
                    </button>
                  </div>
                  <div id="subscribe-msg" role="status" aria-live="polite">
                    {status === 'ok' && (
                      <div className="notification_ok">
                        ¡Gracias! Pronto recibirás noticias de {settings.name}.
                      </div>
                    )}
                    {status === 'error' && (
                      <div className="notification_error">Ingresá un correo electrónico válido.</div>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="bottom-footer">
        <div className="container">
          <div className="content-footer-bottom">
            <div className="copyright">©2026 {settings.name}. Demo local.</div>
            <ul className="menu-bottom">
              <li>
                <Link to="/#contacto">Términos del servicio</Link>
              </li>
              <li>
                <Link to="/#contacto">Privacidad</Link>
              </li>
              <li>
                <Link to="/#contacto">Cookies</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
