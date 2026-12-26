import type { ContactInfo } from '../types';

type ContactInput = Partial<ContactInfo> | null | undefined;

interface ResolvedContact {
  description: string;
  address: string;
  phone: string;
  email: string;
  phoneHref: string;
  mailHref: string;
}

function resolveContact(contact: ContactInput): ResolvedContact {
  const description =
    contact?.description?.trim() ||
    'Bonsáis cultivados con calma, enviados con cuidado. Demo local de una tienda de bonsáis: todos los datos viven en tu navegador.';
  const address =
    contact?.address?.trim() || 'Vivero demo · Envíos a todo el país';
  const phone = contact?.phone?.trim() || '+1 (555) 010-2026';
  const email = contact?.email?.trim() || 'hola@bonsaiyraiz.demo';
  return {
    description,
    address,
    phone,
    email,
    phoneHref: `tel:${phone.replace(/[^+\d]/g, '')}`,
    mailHref: `mailto:${email}?subject=${encodeURIComponent('Asesoría para mi bonsái')}`,
  };
}

/** Bloque de contacto del Footer, reutilizado también por la vista previa admin. */
export function FooterContactDetails({ contact }: { contact?: ContactInput }) {
  const resolved = resolveContact(contact);
  return (
    <>
      <p className="text-variant-2">{resolved.description}</p>
      <ul className="mt-12">
        <li className="mt-12 d-flex align-items-center gap-8">
          <i className="icon icon-mapPinLine fs-20 text-variant-2" aria-hidden="true" />
          <p className="text-white">{resolved.address}</p>
        </li>
        <li className="mt-12 d-flex align-items-center gap-8">
          <i className="icon icon-phone2 fs-20 text-variant-2" aria-hidden="true" />
          <a href={resolved.phoneHref} className="text-white caption-1">
            {resolved.phone}
          </a>
        </li>
        <li className="mt-12 d-flex align-items-center gap-8">
          <i className="icon icon-mail fs-20 text-variant-2" aria-hidden="true" />
          <a href={`mailto:${resolved.email}`} className="text-white caption-1">
            {resolved.email}
          </a>
        </li>
      </ul>
    </>
  );
}

interface ContactSupportCardProps {
  contact?: ContactInput;
  titleId?: string;
  eyebrow?: string;
  heading?: string;
}

/**
 * Tarjeta de asesoría compartida por `/cuenta` y la vista previa de Contenido.
 * Refleja descripción, dirección, teléfono y email persistidos en la Home.
 */
export function ContactSupportCard({
  contact,
  titleId = 'account-support-title',
  eyebrow = 'Asesoría experta',
  heading = '¿Dudas con tu bonsái?',
}: ContactSupportCardProps) {
  const resolved = resolveContact(contact);

  return (
    <section className="bonsai-account-support" aria-labelledby={titleId}>
      <span className="bonsai-account-support-icon" aria-hidden="true">
        <span className="icon icon-support" />
      </span>
      <p className="bonsai-account-support-eyebrow">{eyebrow}</p>
      <h2 id={titleId} className="bonsai-account-support-title">
        {heading}
      </h2>
      <p className="bonsai-account-support-text">{resolved.description}</p>
      <p className="bonsai-account-support-address">
        <span className="icon icon-location" aria-hidden="true" />
        <span>{resolved.address}</span>
      </p>
      <div className="bonsai-account-support-links">
        <a href={resolved.mailHref} className="bonsai-account-support-link">
          <span className="icon icon-mail" aria-hidden="true" />
          {resolved.email}
        </a>
        <a href={resolved.phoneHref} className="bonsai-account-support-link">
          <span className="icon icon-phone2" aria-hidden="true" />
          {resolved.phone}
        </a>
      </div>
    </section>
  );
}
