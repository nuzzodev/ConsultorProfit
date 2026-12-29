import { hasPermission, type Permission } from '~~/shared/utils/permissions'
import type { AuthState } from '~/composables/useAuth'

function throwAuthUnavailable(): never {
  throw createError({
    statusCode: 503,
    statusMessage: 'Servicio temporalmente no disponible',
    data: {
      code: 'AUTH_UNAVAILABLE',
      message:
        'No pudimos verificar tu sesión en este momento. Reintentá en unos segundos.'
    },
    fatal: true
  })
}

export default defineNuxtRouteMiddleware(async (to) => {
  const { user, ensureAuth } = useAuth()

  let state: AuthState
  try {
    state = await ensureAuth()
  } catch {
    throwAuthUnavailable()
  }

  if (state === 'unavailable') {
    throwAuthUnavailable()
  }

  if (state !== 'ok' || !user.value) {
    return navigateTo('/login')
  }

  const requiredPermission = to.meta.requiredPermission as Permission | undefined

  // La autorización se evalúa por nombre de rol, no por ID numérico.
  if (requiredPermission && !hasPermission(user.value.role, requiredPermission)) {
    return navigateTo('/')
  }
})
