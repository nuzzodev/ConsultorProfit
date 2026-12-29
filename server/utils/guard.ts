import type { H3Event } from 'h3'
import type { AuthUser } from '../../shared/types/auth'
import type { RoleName } from '../../shared/types/role'
import { normalizeRole } from '../../shared/types/role'
import { hasPermission, type Permission } from '../../shared/utils/permissions'

/**
 * Requiere autenticación básica.
 * Lanza 401 si no hay sesión válida.
 */
export function requireAuth(event: H3Event): AuthUser {
  // La DB de sesiones no respondió: es un error transitorio, no un 401.
  // Devolvemos 503 para que el cliente reintente sin borrar la cookie.
  if (event.context.authUnavailable) {
    setResponseHeader(event, 'Retry-After', '5')
    throw createError({
      statusCode: 503,
      statusMessage: 'Servicio de autenticación temporalmente no disponible',
      data: {
        code: 'AUTH_UNAVAILABLE',
        message: 'No pudimos verificar tu sesión. Reintentá en unos segundos.'
      }
    })
  }

  const user = event.context.user as AuthUser | null

  if (!user) {
    throw createError({
      statusCode: 401,
      message: 'No autenticado: Inicia sesión para continuar'
    })
  }

  if (!user.isActive) {
    throw createError({
      statusCode: 403,
      message: 'Acceso denegado: Tu cuenta no ha sido aprobada o está inactiva'
    })
  }

  return user
}

/**
 * Requiere uno de los roles indicados (por NOMBRE canónico).
 * Usar solo cuando la regla no se exprese como permiso.
 */
export function requireRole(event: H3Event, allowedRoles: readonly RoleName[]): AuthUser {
  const user = requireAuth(event)
  const role = normalizeRole(user.role)

  if (!role || !allowedRoles.includes(role)) {
    throw createError({
      statusCode: 403,
      message: 'No tienes permisos para realizar esta acción'
    })
  }

  return user
}

/**
 * Requiere un permiso del dominio. Es la forma recomendada de proteger
 * endpoints: la regla vive en shared/utils/permissions.ts.
 */
export function requirePermission(event: H3Event, permission: Permission): AuthUser {
  const user = requireAuth(event)

  if (!hasPermission(user.role, permission)) {
    throw createError({
      statusCode: 403,
      message: 'No tienes permisos para realizar esta acción'
    })
  }

  return user
}

/**
 * Verifica un rol permitido sin lanzar error.
 */
export function hasRole(event: H3Event, allowedRoles: readonly RoleName[]): boolean {
  const user = event.context.user as AuthUser | null

  if (!user || !user.isActive) return false

  const role = normalizeRole(user.role)
  return !!role && allowedRoles.includes(role)
}

/**
 * Verifica un permiso sin lanzar error.
 */
export function userCan(event: H3Event, permission: Permission): boolean {
  const user = event.context.user as AuthUser | null
  return !!user && hasPermission(user.role, permission)
}
