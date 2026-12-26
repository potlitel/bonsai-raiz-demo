const PBKDF2_ITERATIONS = 150_000;
const PBKDF2_BITS = 256;
const SALT_BYTES = 16;

export class CryptoUnavailableError extends Error {
  constructor() {
    super(
      'La criptografía del navegador (crypto.subtle) no está disponible en este contexto. ' +
        'Usá la demo en HTTPS o en http://localhost para iniciar sesión.',
    );
    this.name = 'CryptoUnavailableError';
    Object.setPrototypeOf(this, CryptoUnavailableError.prototype);
  }
}

export function isCryptoAvailable(): boolean {
  try {
    return typeof globalThis.crypto !== 'undefined' && Boolean(globalThis.crypto?.subtle);
  } catch {
    return false;
  }
}

function requireSubtle(): SubtleCrypto {
  if (!isCryptoAvailable()) {
    throw new CryptoUnavailableError();
  }
  return globalThis.crypto.subtle;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSalt(): string {
  requireSubtle();
  const bytes = new Uint8Array(new ArrayBuffer(SALT_BYTES));
  globalThis.crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

/** Deriva el hash PBKDF2-SHA-256 de la contraseña. Devuelve base64. */
export async function derivePassword(password: string, saltBase64: string): Promise<string> {
  const subtle = requireSubtle();
  const key = await subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: base64ToBytes(saltBase64) as BufferSource,
      iterations: PBKDF2_ITERATIONS,
    },
    key,
    PBKDF2_BITS,
  );
  return bytesToBase64(new Uint8Array(bits));
}

/** Comparación en tiempo constante sobre los bytes decodificados. */
export function timingSafeEqualBase64(a: string, b: string): boolean {
  let left: Uint8Array<ArrayBuffer>;
  let right: Uint8Array<ArrayBuffer>;
  try {
    left = base64ToBytes(a);
    right = base64ToBytes(b);
  } catch {
    return false;
  }
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const x = i < left.length ? left[i] : 0;
    const y = i < right.length ? right[i] : 0;
    diff |= x ^ y;
  }
  return diff === 0;
}

export async function verifyPassword(
  password: string,
  saltBase64: string,
  expectedHashBase64: string,
): Promise<boolean> {
  const derived = await derivePassword(password, saltBase64);
  return timingSafeEqualBase64(derived, expectedHashBase64);
}
