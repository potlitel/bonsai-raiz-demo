import { useRef, useState, type FormEvent } from 'react';
import { isValidEmail } from '../db/authRepository';
import { LeadValidationError, leadsRepository } from '../db/repositories';
import { useStore } from '../state/StoreContext';

interface ContactErrors {
  name?: string;
  email?: string;
  message?: string;
}

type ContactStatus = 'idle' | 'submitting' | 'ok' | 'error';

const FIELD_ORDER: Array<keyof ContactErrors> = ['name', 'email', 'message'];

export function ContactForm() {
  const { db } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<ContactStatus>('idle');
  const [formMessage, setFormMessage] = useState('');
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const validate = (): ContactErrors => {
    const next: ContactErrors = {};
    if (!name.trim()) next.name = 'Escribe tu nombre.';
    if (!isValidEmail(email)) next.email = 'Ingresá un correo electrónico válido.';
    if (!message.trim()) next.message = 'Escribe tu mensaje.';
    return next;
  };

  const clearFieldError = (field: keyof ContactErrors) => {
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (status === 'error' || status === 'ok') {
      setStatus('idle');
      setFormMessage('');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;
    setFormMessage('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const first = FIELD_ORDER.find((field) => nextErrors[field]);
      if (first === 'name') nameRef.current?.focus();
      else if (first === 'email') emailRef.current?.focus();
      else if (first === 'message') messageRef.current?.focus();
      return;
    }
    if (!db) {
      setStatus('error');
      setFormMessage('El almacenamiento local aún no está listo. Intentá nuevamente en unos segundos.');
      return;
    }

    setStatus('submitting');
    try {
      const lead = await leadsRepository.addContact(db, { name, email, message });
      setStatus('ok');
      setFormMessage(
        `¡Gracias, ${lead.name}! Recibimos tu mensaje. Este es un demo local: tu consulta quedó guardada solo en este navegador y no se envía por correo.`,
      );
      setName('');
      setEmail('');
      setMessage('');
      setErrors({});
    } catch (error) {
      setStatus('error');
      setFormMessage(
        error instanceof LeadValidationError
          ? error.message
          : 'No se pudo guardar tu mensaje. Intentá nuevamente.',
      );
    }
  };

  const isSubmitting = status === 'submitting';

  return (
    <form className="form-contact bonsai-contact-form" onSubmit={handleSubmit} noValidate>
      <div className="row">
        <div className="col-md-6">
          <div className={`box${errors.name ? ' is-invalid' : ''}`}>
            <label className="label" htmlFor="contact-name">
              Nombre
            </label>
            <input
              ref={nameRef}
              id="contact-name"
              name="name"
              type="text"
              className="form-control"
              autoComplete="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError('name');
              }}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
            />
            {errors.name && (
              <p id="contact-name-error" className="bonsai-form-error" role="alert">
                {errors.name}
              </p>
            )}
          </div>
        </div>
        <div className="col-md-6">
          <div className={`box${errors.email ? ' is-invalid' : ''}`}>
            <label className="label" htmlFor="contact-email">
              Correo electrónico
            </label>
            <input
              ref={emailRef}
              id="contact-email"
              name="email"
              type="email"
              className="form-control"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError('email');
              }}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
            />
            {errors.email && (
              <p id="contact-email-error" className="bonsai-form-error" role="alert">
                {errors.email}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className={`box${errors.message ? ' is-invalid' : ''}`}>
        <label className="label" htmlFor="contact-message">
          Mensaje
        </label>
        <textarea
          ref={messageRef}
          id="contact-message"
          name="message"
          className="form-control"
          rows={5}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            clearFieldError('message');
          }}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={
            errors.message ? 'contact-message-help contact-message-error' : 'contact-message-help'
          }
        />
        <p id="contact-message-help" className="bonsai-form-help">
          Este es un demo local: tu mensaje se guarda solo en este navegador y no se envía por
          correo.
        </p>
        {errors.message && (
          <p id="contact-message-error" className="bonsai-form-error" role="alert">
            {errors.message}
          </p>
        )}
      </div>
      <div className="bonsai-contact-feedback" role="status" aria-live="polite">
        {status === 'ok' && formMessage && (
          <p className="bonsai-form-success">{formMessage}</p>
        )}
        {status === 'error' && formMessage && (
          <p className="bonsai-form-error" role="alert">
            {formMessage}
          </p>
        )}
      </div>
      <button type="submit" className="tf-btn primary" disabled={isSubmitting}>
        {isSubmitting ? 'Guardando…' : 'Enviar mensaje'}
      </button>
    </form>
  );
}
