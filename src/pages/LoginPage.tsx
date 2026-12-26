import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { sanitizeNextPath } from '../components/ProtectedRoute';
import { isValidEmail } from '../db/authRepository';
import { commerceErrorMessage } from '../state/commerceError';
import { useAuth } from '../state/AuthContext';
import { useStore } from '../state/StoreContext';
import { useToast } from '../state/ToastContext';

type Tab = 'login' | 'register';

interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  className: string;
}

function passwordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: 'Escribí una contraseña de al menos 8 caracteres.', className: '' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score === 0) return { score: 0, label: 'Muy débil: usá al menos 8 caracteres.', className: 'is-weak' };
  if (score === 1) return { score: 1, label: 'Débil: agregá mayúsculas, números o símbolos.', className: 'is-weak' };
  if (score === 2) return { score: 2, label: 'Regular: sumá un símbolo para reforzarla.', className: 'is-fair' };
  if (score === 3) return { score: 3, label: 'Buena contraseña.', className: 'is-good' };
  return { score: 4, label: 'Excelente contraseña.', className: 'is-excellent' };
}

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
  form?: string;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="box-fieldset">
      <label htmlFor={id}>
        {label}
        <span>*</span>:
      </label>
      <div className="box-password">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          className="form-contact style-1 password-field"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button"
          className="bonsai-password-toggle"
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          <span className={`icon ${visible ? 'icon-eye-off' : 'icon-eye'}`} aria-hidden="true" />
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {error && (
        <p className="bonsai-field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function LoginPage() {
  const { settings } = useStore();
  const { login, register, cryptoAvailable } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get('next');
  const next = rawNext ? sanitizeNextPath(rawNext, '') : '';

  const [tab, setTab] = useState<Tab>(() =>
    searchParams.get('tab') === 'registro' ? 'register' : 'login',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setTab('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrors({});
  };

  const strength = passwordStrength(password);

  useEffect(() => {
    document.title = `Entrar — ${settings.name}`;
  }, [settings.name]);

  const validate = (mode: Tab): FieldErrors => {
    const nextErrors: FieldErrors = {};
    if (mode === 'register' && name.trim().length < 2) {
      nextErrors.name = 'Escribe tu nombre (al menos 2 caracteres).';
    }
    if (!isValidEmail(email)) {
      nextErrors.email = 'Escribe un correo válido, por ejemplo tu@correo.demo.';
    }
    if (mode === 'login' && !password) {
      nextErrors.password = 'Escribe tu contraseña.';
    }
    if (mode === 'register' && password.length < 8) {
      nextErrors.password = 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (mode === 'register' && confirm !== password) {
      nextErrors.confirm = 'Las contraseñas no coinciden.';
    }
    return nextErrors;
  };

  const handleSuccess = (
    userName: string,
    capped: string[],
    role: 'admin' | 'customer',
  ) => {
    if (capped.length > 0) {
      toast.info(
        `Tu carrito de invitado se fusionó con tope de stock en: ${capped.join(', ')}.`,
      );
    }
    toast.success(`Bienvenido${userName ? `, ${userName}` : ''}. Sesión iniciada.`);
    const fallback = role === 'admin' ? '/admin' : '/cuenta';
    navigate(next || fallback, { replace: true });
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fieldErrors = validate(tab);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (tab === 'login') {
        const result = await login(email, password);
        handleSuccess(result.user.name, result.cappedProductNames, result.user.role);
      } else {
        const result = await register({ name, email, password });
        handleSuccess(result.user.name, result.cappedProductNames, result.user.role);
      }
    } catch (error) {
      setErrors({
        form: commerceErrorMessage(error, 'No se pudo iniciar sesión. Intenta nuevamente.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      className={`flat-section bonsai-auth-page${motionPaused ? ' is-motion-paused' : ''}`}
    >
      <span className="bonsai-auth-blob is-one" aria-hidden="true" />
      <span className="bonsai-auth-blob is-two" aria-hidden="true" />
      <span className="bonsai-auth-blob is-three" aria-hidden="true" />
      <div className="container">
        <div className="text-center bonsai-auth-header">
          <div className="text-subtitle text-primary">Cuenta</div>
          <h1 className="mt-4">
            Entrar a tu <span className="bonsai-auth-gradient-text">cuenta</span>
          </h1>
          <p className="bonsai-auth-subtitle">
            Accedé a tus pedidos, favoritos y al checkout en segundos.
          </p>
        </div>

        <div className="flat-account bg-surface bonsai-auth-box">
          <aside className="bonsai-auth-visual">
            <img
              src="/images/bonsai/bosque-zelkova.jpg"
              alt="Bosque de zelkovas sobre bandeja ovalada de cerámica"
            />
            <div className="bonsai-auth-visual-overlay">
              <p className="bonsai-auth-visual-brand">{settings.name}</p>
              <h2 className="bonsai-auth-visual-title">Tu rincón verde, a un paso</h2>
              <ul className="bonsai-auth-visual-list">
                <li>
                  <span className="icon icon-guarantee" aria-hidden="true" />
                  Envío protegido, puerta a puerta
                </li>
                <li>
                  <span className="icon icon-package" aria-hidden="true" />
                  Embalaje pensado para cada especie
                </li>
                <li>
                  <span className="icon icon-support" aria-hidden="true" />
                  Asesoría de cuidados incluida
                </li>
              </ul>
              <div className="bonsai-auth-visual-chips">
                <span className="bonsai-auth-chip">
                  <span className="icon icon-star" aria-hidden="true" /> 4.8 · +120 reseñas
                </span>
                <span className="bonsai-auth-chip">
                  <span className="icon icon-heart" aria-hidden="true" /> Favoritos en tu cuenta
                </span>
              </div>
            </div>
            <button
              type="button"
              className="bonsai-auth-motion-toggle"
              onClick={() => setMotionPaused((current) => !current)}
            >
              {motionPaused ? 'Reanudar animación' : 'Pausar animación'}
            </button>
          </aside>

          <div className="bonsai-auth-panel">
          <div
            className="bonsai-auth-tabs"
            role="tablist"
            aria-label="Acceso a la cuenta"
            data-active={tab}
          >
            <span className="bonsai-auth-tab-thumb" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              className={`bonsai-auth-tab${tab === 'login' ? ' is-active' : ''}`}
              onClick={() => {
                setTab('login');
                setErrors({});
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              className={`bonsai-auth-tab${tab === 'register' ? ' is-active' : ''}`}
              onClick={() => {
                setTab('register');
                setErrors({});
              }}
            >
              Registro
            </button>
          </div>

          <div key={tab} className="bonsai-auth-form-swap">
          <h2 className="title text-center mt-20">
            {tab === 'login' ? 'Qué bueno verte de nuevo' : 'Creá tu cuenta en segundos'}
          </h2>
          <p className="text-center caption-1 text-variant-1 mt-8">
            {tab === 'login'
              ? 'Iniciá sesión para continuar con tu compra y seguir tus pedidos.'
              : 'Registrate gratis y fusionamos tu carrito de invitado automáticamente.'}
          </p>

          <p className="bonsai-demo-notice mt-12" role="note">
            Login local de demostración: tus datos quedan solo en este navegador (IndexedDB) y
            no constituyen seguridad real ni se envían a ningún servidor.
          </p>

          {!cryptoAvailable && (
            <p className="bonsai-demo-notice is-error mt-12" role="alert">
              La criptografía del navegador (crypto.subtle) no está disponible en este contexto.
              Usá la demo en HTTPS o en http://localhost para iniciar sesión.
            </p>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-20">
            {errors.form && (
              <p className="bonsai-field-error bonsai-form-error" role="alert">
                {errors.form}
              </p>
            )}

            {tab === 'register' && (
              <fieldset className="box-fieldset">
                <label htmlFor="auth-name">
                  Nombre<span>*</span>:
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  className="form-contact style-1"
                  placeholder="Tu nombre"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'auth-name-error' : undefined}
                />
                {errors.name && (
                  <p className="bonsai-field-error" id="auth-name-error">
                    {errors.name}
                  </p>
                )}
              </fieldset>
            )}

            <fieldset className="box-fieldset">
              <label htmlFor="auth-email">
                Correo<span>*</span>:
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="username"
                className="form-contact style-1"
                placeholder="tu@correo.demo"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
              />
              {errors.email && (
                <p className="bonsai-field-error" id="auth-email-error">
                  {errors.email}
                </p>
              )}
            </fieldset>

            <PasswordField
              id="auth-password"
              label="Contraseña"
              value={password}
              onChange={setPassword}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              placeholder="Contraseña"
              error={errors.password}
            />

            {tab === 'register' && (
              <div className="bonsai-password-strength" aria-live="polite">
                <div className="bonsai-password-strength-track">
                  <div
                    className={`bonsai-password-strength-fill ${strength.className}`}
                    style={{ width: `${strength.score * 25}%` }}
                  />
                </div>
                <p className={`bonsai-password-strength-label ${strength.className}`}>
                  {strength.label}
                </p>
              </div>
            )}

            {tab === 'register' && (
              <PasswordField
                id="auth-confirm"
                label="Repite la contraseña"
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
                placeholder="Contraseña"
                error={errors.confirm}
              />
            )}

            <button
              type="submit"
              className="tf-btn primary w-100 mt-12 bonsai-auth-submit"
              disabled={submitting || !cryptoAvailable}
              aria-busy={submitting}
            >
              <span>
                {submitting
                  ? 'Un momento…'
                  : tab === 'login'
                    ? 'Iniciar sesión'
                    : 'Crear cuenta'}
              </span>
              <span className="icon icon-arrow-right2" aria-hidden="true" />
            </button>
          </form>
          </div>

          <div className="bonsai-demo-creds mt-20">
            <p className="caption-1 text-variant-1">Cuentas demo · tocá para autocompletar</p>
            <div className="bonsai-demo-chips">
              <button
                type="button"
                className="bonsai-demo-chip"
                onClick={() => fillDemo('admin@bonsai.local', 'Admin1234!')}
              >
                <span className="icon icon-lockbox" aria-hidden="true" />
                Admin · admin@bonsai.local
              </button>
              <button
                type="button"
                className="bonsai-demo-chip"
                onClick={() => fillDemo('cliente@bonsai.local', 'Cliente1234!')}
              >
                <span className="icon icon-lockbox" aria-hidden="true" />
                Cliente · cliente@bonsai.local
              </button>
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
