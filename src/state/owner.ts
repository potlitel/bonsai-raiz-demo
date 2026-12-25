export interface OwnerSession {
  userId?: string | null;
}

/**
 * Devuelve el propietario activo de carrito y favoritos.
 * En Fase 2 todavía no existe sesión, por lo que el valor es `guest`.
 * En Fase 3 `AuthProvider` podrá pasar la sesión y el formato será `u:<userId>`.
 */
export function ownerId(session?: OwnerSession | null): string {
  return session?.userId ? `u:${session.userId}` : 'guest';
}

export const ACTIVE_OWNER_ID = ownerId();
