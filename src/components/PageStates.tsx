import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface LoadingStateProps {
  message?: string;
  className?: string;
  textClassName?: string;
  spinnerClassName?: string;
}

/** Estado de carga temático (reutiliza `.bonsai-loading` del demo). */
export function LoadingState({
  message = 'Cargando…',
  className = 'bonsai-loading',
  textClassName = 'h6 fw-5',
  spinnerClassName,
}: LoadingStateProps) {
  return (
    <div className={className} role="status" aria-live="polite">
      {spinnerClassName && <span className={spinnerClassName} aria-hidden="true" />}
      <p className={textClassName}>{message}</p>
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  message?: ReactNode;
  detail?: string | null;
  eyebrow?: string;
  headingLevel?: 'h1' | 'h2';
  headingClassName?: string;
  className?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

/** Estado de error temático con botón “Reintentar”. */
export function ErrorState({
  title,
  message,
  detail,
  eyebrow,
  headingLevel = 'h2',
  headingClassName = 'h5 fw-7',
  className = 'bonsai-notice',
  onRetry,
  retryLabel = 'Reintentar',
}: ErrorStateProps) {
  const Heading = headingLevel;
  return (
    <div className={className} role="alert">
      {eyebrow && <div className="text-subtitle text-primary">{eyebrow}</div>}
      <Heading className={headingClassName}>{title}</Heading>
      {message && <p className="mt-12 text-variant-1">{message}</p>}
      {detail && <p className="bonsai-notice-detail">{detail}</p>}
      {onRetry && (
        <button type="button" className="tf-btn primary mt-20" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message?: ReactNode;
  eyebrow?: string;
  iconClassName?: string;
  headingLevel?: 'h1' | 'h2';
  headingClassName?: string;
  className?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  actionClassName?: string;
  children?: ReactNode;
}

/** Estado vacío temático con icono y llamada a la acción opcional. */
export function EmptyState({
  title,
  message,
  eyebrow,
  iconClassName,
  headingLevel = 'h2',
  headingClassName = 'h5 fw-7',
  className = 'bonsai-notice',
  actionLabel,
  actionTo,
  onAction,
  actionClassName = 'tf-btn primary mt-20',
  children,
}: EmptyStateProps) {
  const Heading = headingLevel;
  return (
    <div className={className} role="status">
      {eyebrow && <div className="text-subtitle text-primary">{eyebrow}</div>}
      {iconClassName && (
        <div className="bonsai-catalog-empty-icon" aria-hidden="true">
          <span className={iconClassName} />
        </div>
      )}
      <Heading className={headingClassName}>{title}</Heading>
      {message && <p className="mt-12 text-variant-1">{message}</p>}
      {children ??
        (actionLabel && actionTo ? (
          <Link to={actionTo} className={actionClassName}>
            {actionLabel}
          </Link>
        ) : actionLabel && onAction ? (
          <button type="button" className={actionClassName} onClick={onAction}>
            {actionLabel}
          </button>
        ) : null)}
    </div>
  );
}
