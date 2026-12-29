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

export default defineNuxtRouteMiddleware(async () => {
  const { ensureAuth } = useAuth()

  let state: AuthState
  try {
    state = await ensureAuth()
  } catch {
    // Si la comprobación falla de forma inesperada, no expulsar al login:
    // es más seguro mostrar el error reintentable que borrar la sesión.
    throwAuthUnavailable()
  }

  if (state === 'ok') return

  if (state === 'unavailable') {
    throwAuthUnavailable()
  }

  // state === 'unauthenticated'
  return navigateTo('/login')
})
