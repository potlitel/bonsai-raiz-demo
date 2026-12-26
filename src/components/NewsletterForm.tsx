import { useState, type FormEvent } from 'react';
import { isValidEmail } from '../db/authRepository';
import { LeadValidationError, leadsRepository } from '../db/repositories';
import { useStore } from '../state/StoreContext';

type NewsletterStatus = 'idle' | 'submitting' | 'ok' | 'existing' | 'error';

export function NewsletterForm() {
  const { db, settings } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<NewsletterStatus>('idle');
  const [message, setMessage] = useState('');

  const showError = (text: string) => {
    setStatus('error');
    setMessage(text);
  };

  const handleSubscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'submitting') return;
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      showError('Ingresá un correo electrónico válido.');
      return;
    }
    if (!db) {
      showError('El almacenamiento local aún no está listo. Intentá nuevamente en unos segundos.');
      return;
    }

    setStatus('submitting');
    setMessage('');
    try {
      const result = await leadsRepository.addNewsletter(db, trimmed);
      if (result.status === 'existing') {
        setStatus('existing');
        setMessage('Este correo ya está suscripto al newsletter.');
        return;
      }
      setStatus('ok');
      setMessage(
        `¡Gracias! Te suscribiste con ${result.lead.email}. Pronto recibirás noticias de ${settings.name}.`,
      );
      setEmail('');
    } catch (error) {
      if (error instanceof LeadValidationError) {
        showError(error.message);
      } else {
        showError('No se pudo guardar tu suscripción. Intentá nuevamente.');
      }
    }
  };

  const isError = status === 'error';
  const isSubmitting = status === 'submitting';

  return (
    <form className="mt-12" id="subscribe-form" onSubmit={handleSubscribe} noValidate>
      <div id="subscribe-content">
        <span className="icon-left icon-mail" aria-hidden="true" />
        <input
          type="email"
          name="email"
          id="subscribe-email"
          placeholder="Tu correo electrónico"
          autoComplete="email"
          aria-label="Correo electrónico para el newsletter"
          aria-invalid={isError}
          aria-describedby="subscribe-msg"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status !== 'idle' && status !== 'submitting') {
              setStatus('idle');
              setMessage('');
            }
          }}
        />
        <button
          type="submit"
          id="subscribe-button"
          className="button-subscribe"
          aria-label={isSubmitting ? 'Suscribiendo al newsletter' : 'Suscribirse al newsletter'}
          disabled={isSubmitting}
        >
          <i className="icon icon-send" aria-hidden="true" />
        </button>
      </div>
      <div id="subscribe-msg" role="status" aria-live="polite">
        {status === 'ok' && <div className="notification_ok">{message}</div>}
        {status === 'existing' && <div className="notification_ok">{message}</div>}
        {isError && (
          <div className="notification_error" role="alert">
            {message}
          </div>
        )}
      </div>
    </form>
  );
}
