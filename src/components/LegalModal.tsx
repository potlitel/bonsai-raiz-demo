import { Modal } from './Modal';

export type LegalDocumentKey = 'terms' | 'privacy' | 'storage';

interface LegalDocument {
  title: string;
  eyebrow: string;
  paragraphs: string[];
  bullets?: string[];
}

export const LEGAL_DOCUMENTS: Record<LegalDocumentKey, LegalDocument> = {
  terms: {
    title: 'Términos del demo',
    eyebrow: 'Legal · Demo local',
    paragraphs: [
      'Bonsái & Raíz es una demostración local de tienda de bonsáis. No existen ventas reales, envíos reales ni cobros: los precios, el stock, los cupones y los pedidos son datos de ejemplo con fines demostrativos.',
      'Los pedidos que confirmás quedan guardados únicamente en este navegador y no llegan a ninguna tienda, depósito ni pasarela de pago. Los pagos son simulados y nunca se solicitan datos reales de tarjeta.',
      'El catálogo, las guías y el contenido pueden restablecerse desde El invernadero o borrando los datos del sitio en el navegador. La disponibilidad y los precios pueden cambiar sin aviso porque forman parte de la demo.',
    ],
  },
  privacy: {
    title: 'Privacidad y datos locales',
    eyebrow: 'Legal · Privacidad',
    paragraphs: [
      'Esta demo no tiene backend ni servidores propios: no envía tus datos personales a ningún servicio externo. La cuenta, el carrito, los favoritos, los pedidos, los mensajes de contacto y las suscripciones al newsletter se guardan solo en el almacenamiento local de tu navegador.',
      'Los formularios de contacto y newsletter son demostrativos: la información queda registrada en tu navegador y no se envía por correo ni se comparte con terceros.',
      'Podés eliminar toda la información local borrando los datos del sitio desde la configuración de tu navegador. Al volver a abrir la aplicación se recreará el contenido inicial de la demo.',
    ],
  },
  storage: {
    title: 'Almacenamiento local',
    eyebrow: 'Legal · Almacenamiento',
    paragraphs: [
      'La aplicación usa IndexedDB (base local “bonsai-store”) para guardar el catálogo, las guías, los usuarios demo, el carrito, los favoritos, los pedidos, los cupones y los leads de contacto y newsletter.',
      'El descarte del aviso de demo local se guarda en sessionStorage con la clave “bonsai-demo-banner-dismissed”, por lo que vuelve a mostrarse al iniciar una sesión nueva del navegador.',
      'No se utilizan cookies de seguimiento ni analítica. Borrar los datos del sitio elimina cuentas, pedidos, leads y preferencias locales; el contenido de ejemplo se vuelve a sembrar automáticamente al recargar.',
    ],
  },
};

interface LegalModalProps {
  documentKey: LegalDocumentKey | null;
  onClose: () => void;
}

export function LegalModal({ documentKey, onClose }: LegalModalProps) {
  if (!documentKey) return null;
  const doc = LEGAL_DOCUMENTS[documentKey];

  return (
    <Modal
      open
      id="legalModal"
      titleId="legalModalTitle"
      onClose={onClose}
      dialogClassName="bonsai-legal-dialog"
    >
      <div className="bonsai-legal-modal">
        <header className="bonsai-legal-head">
          <div>
            <p className="bonsai-legal-eyebrow">{doc.eyebrow}</p>
            <h2 className="bonsai-legal-title" id="legalModalTitle">
              {doc.title}
            </h2>
          </div>
          <button
            type="button"
            className="bonsai-legal-close"
            onClick={onClose}
            aria-label={`Cerrar ${doc.title}`}
          >
            <span className="icon icon-close2" aria-hidden="true" />
          </button>
        </header>
        <div className="bonsai-legal-body">
          {doc.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <div className="bonsai-legal-actions">
          <button type="button" className="tf-btn primary" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </Modal>
  );
}
