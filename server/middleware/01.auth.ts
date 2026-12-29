import { sessionService, type SessionInfo } from '../services/sessionService'
import { normalizeRole } from '../../shared/types/role'
import { AUTH_COOKIE_NAME, authCookieOptions } from '../utils/authCookie'

/**
 * Endpoints públicos que no necesitan validar la cookie de sesión.
 * Evitamos una consulta a PostgreSQL por cada uno.
 */
const PUBLIC_API_PREFIXES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/recover',
  '/api/dolar',
  '/api/profit/test'
]

/**
 * Assets estáticos. El middleware de Nitro corre para TODAS las requests,
 * incluidos los chunks de JS/CSS y las imágenes. Validar sesión contra la
 * DB por cada asset agota el pool de PostgreSQL y es la causa de los 500
 * intermitentes y de la sensación de "condición de carrera".
 */
function isStaticAsset(path: string): boolean {
  // Las rutas /api/* siempre se validan (salvo las públicas de arriba).
  if (path.startsWith('/api/')) return false

  if (path.startsWith('/_nuxt') || path.startsWith('/__nuxt')) return true
  if (path.startsWith('/favicon')) return true
  if (path === '/robots.txt' || path === '/sitemap.xml') return true

  return /\.(?:js|mjs|css|map|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot)$/i.test(path)
}

function isPublicApi(path: string): boolean {
  return PUBLIC_API_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  )
}

export default defineEventHandler(async (event) => {
  const path = (event.path || '/').split('?')[0] || '/'

  // 1. Inicializar contexto
  event.context.user = null
  event.context.token = null
  event.context.authUnavailable = false

  // 2. No gastar una conexión en assets ni en endpoints públicos
  if (isStaticAsset(path) || isPublicApi(path)) {
    return
  }

  // 3. Obtener token de la cookie
  const token = getCookie(event, AUTH_COOKIE_NAME)

  if (!token) {
    return
  }

  // 4. Validar sesión contra la base de datos.
  //    Un error de DB NO debe borrar la cookie ni tirar un 500 global:
  //    se marca la request como "auth no disponible" y los endpoints
  //    protegidos responden 503 para que el cliente reintente.
  let session: SessionInfo | null

  try {
    session = await sessionService.validateSession(token)
  } catch (error) {
    console.error('[auth] No se pudo validar la sesión:', error)
    event.context.authUnavailable = true
    return
  }

  if (!session) {
    // Sesión inexistente o expirada: ahora sí corresponde limpiar la cookie.
    deleteCookie(event, AUTH_COOKIE_NAME, authCookieOptions(event))
    return
  }

  // 5. Verificar que el usuario esté activo
  if (!session.userIsActive) {
    // Si el usuario fue desactivado, destruir la sesión.
    await sessionService.destroySession(token).catch(() => {
      // Si la DB falla, igual limpiamos la cookie.
    })
    deleteCookie(event, AUTH_COOKIE_NAME, authCookieOptions(event))
    return
  }

  // 6. Asignar usuario validado al contexto
  event.context.user = {
    id: session.userId,
    name: session.userName,
    lastName: session.userLastName,
    idCard: session.userIdCard,
    roleId: session.userRoleId,
    role: normalizeRole(session.userRole),
    imgUrl: session.userImgUrl,
    fontSize: session.userFontSize,
    isActive: session.userIsActive
  }

  // 7. Guardar token para uso en logout
  event.context.token = token
})
