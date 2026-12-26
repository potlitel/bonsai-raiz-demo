import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../state/AuthContext';

/** Solo permite rutas internas (empiezan con `/` y no con `//`). */
export function sanitizeNextPath(
  next: string | null | undefined,
  fallback = '/cuenta',
): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return fallback;
  }
  return next;
}

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-loading" role="status" aria-live="polite">
            <p className="h6 fw-5">Cargando…</p>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/entrar?next=${next}`} replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return (
      <section className="flat-section">
        <div className="container">
          <div className="bonsai-notice" role="alert">
            <h1 className="h4 fw-7">Acceso denegado</h1>
            <p className="mt-12 text-variant-1">
              No tienes permisos para acceder a esta sección.
            </p>
            <Link to="/cuenta" className="tf-btn primary mt-20">
              Ir a mi cuenta
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
