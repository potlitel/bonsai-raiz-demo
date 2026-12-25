export function commerceErrorMessage(
  error: unknown,
  fallback = 'No se pudo completar la operación.',
): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
