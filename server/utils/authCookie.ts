import { getRequestProtocol, type H3Event } from 'h3'

export const AUTH_COOKIE_NAME = 'auth_token'

/**
 * Opciones de la cookie de sesión.
 *
 * El flag `Secure` solo debe activarse cuando la conexión es HTTPS.
 * Si se activa sobre HTTP, el navegador rechaza la cookie y el usuario
 * queda "logueado" en el POST pero sin sesión en las siguientes requests.
 *
 * Prioridad:
 *   1. AUTH_COOKIE_SECURE=true|false (override explícito)
 *   2. Protocolo real de la request (respeta x-forwarded-proto)
 */
export function authCookieOptions(event: H3Event) {
  const override = process.env.AUTH_COOKIE_SECURE

  const secure =
    override === 'true'
      ? true
      : override === 'false'
        ? false
        : getRequestProtocol(event) === 'https'

  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/',
  }
}
