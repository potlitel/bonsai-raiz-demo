import { ContactForm } from '../ContactForm';
import { useStore } from '../../state/StoreContext';

export function ContactSection() {
  const { content } = useStore();
  const contact = content?.contact;
  const description =
    contact?.description?.trim() ||
    'Bonsáis cultivados con calma, enviados con cuidado. Demo local de una tienda de bonsáis: todos los datos viven en tu navegador.';
  const address = contact?.address?.trim() || 'Vivero demo · Envíos a todo el país';
  const phone = contact?.phone?.trim() || '+1 (555) 010-2026';
  const email = contact?.email?.trim() || 'hola@bonsaiyraiz.demo';
  const phoneHref = `tel:${phone.replace(/[^+\d]/g, '')}`;
  const mailHref = `mailto:${email}?subject=${encodeURIComponent('Asesoría para mi bonsái')}`;

  return (
    <section
      className="flat-section flat-contact bonsai-contact-section"
      id="contacto"
      aria-labelledby="home-contact-title"
    >
      <div className="container">
        <div className="row align-items-start">
          <div className="col-lg-5">
            <div className="contact-content">
              <div className="text-subtitle text-primary">Contacto</div>
              <h2 id="home-contact-title" className="h4 mt-4">
                Hablemos de tu próximo bonsái
              </h2>
              <p className="mt-12 text-variant-1">{description}</p>
              <div className="contact-info">
                <h3 className="h6">Datos de contacto</h3>
                <div className="box">
                  <div className="title fw-6">Dirección</div>
                  <p className="text-variant-1">{address}</p>
                </div>
                <div className="box">
                  <div className="title fw-6">Teléfono</div>
                  <a href={phoneHref} className="caption-1 text-black">
                    {phone}
                  </a>
                </div>
                <div className="box">
                  <div className="title fw-6">Correo</div>
                  <a href={mailHref} className="caption-1 text-black">
                    {email}
                  </a>
                </div>
              </div>
            </div>
          </div>
          <div className="col-lg-7">
            <div className="box-contact-v2">
              <h3 className="h5 mb-20">Escribinos</h3>
              <ContactForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
