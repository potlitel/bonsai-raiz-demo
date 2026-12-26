import { useState } from 'react';
import { Link } from 'react-router';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';
import { FooterContactDetails } from './ContactSupportCard';
import { LegalModal, type LegalDocumentKey } from './LegalModal';
import { NewsletterForm } from './NewsletterForm';

const SOCIAL_NETWORKS = [
  { name: 'Facebook', icon: 'icon-facebook' },
  { name: 'LinkedIn', icon: 'icon-linkedin' },
  { name: 'Pinterest', icon: 'icon-pinterest' },
  { name: 'Instagram', icon: 'icon-instagram' },
  { name: 'YouTube', icon: 'icon-youtube' },
];

const LEGAL_LINKS: Array<{ key: LegalDocumentKey; label: string }> = [
  { key: 'terms', label: 'Términos del demo' },
  { key: 'privacy', label: 'Privacidad y datos locales' },
  { key: 'storage', label: 'Almacenamiento local' },
];

export function Footer() {
  const { settings, content } = useStore();
  const { toast } = useToast();
  const [legalDoc, setLegalDoc] = useState<LegalDocumentKey | null>(null);

  return (
    <footer className="footer">
      <div className="top-footer">
        <div className="container">
          <div className="content-footer-top">
            <div className="footer-logo">
              <span className="bonsai-wordmark">{settings.name}</span>
            </div>
            <div className="wd-social">
              <span>Seguinos:</span>
              <ul className="list-social d-flex align-items-center">
                {SOCIAL_NETWORKS.map((network) => (
                  <li key={network.name}>
                    <button
                      type="button"
                      className="box-icon w-40 social bonsai-social-button"
                      aria-label={`${network.name} (no disponible en el demo)`}
                      onClick={() =>
                        toast.info(
                          `${network.name} es solo una referencia visual en este demo local.`,
                        )
                      }
                    >
                      <i className={`icon ${network.icon}`} aria-hidden="true" />
                    </button>
                  </li>
                ))}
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
                <FooterContactDetails contact={content?.contact} />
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
                <NewsletterForm />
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
              {LEGAL_LINKS.map((link) => (
                <li key={link.key}>
                  <button
                    type="button"
                    className="bonsai-legal-link"
                    aria-haspopup="dialog"
                    onClick={() => setLegalDoc(link.key)}
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <LegalModal documentKey={legalDoc} onClose={() => setLegalDoc(null)} />
    </footer>
  );
}
