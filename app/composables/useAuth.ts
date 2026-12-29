import type { AuthUser, LoginDTO, AuthResponse } from '~~/shared/types/auth'
import { normalizeRole } from '~~/shared/types/role'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export type AuthState = 'ok' | 'unauthenticated' | 'unavailable'

export const useAuth = () => {
  const user = useState<AuthUser | null>('auth_user', () => null)
  const isLoaded = useState<boolean>('auth_is_loaded', () => false)
  // true cuando el último intento falló por un error transitorio (5xx/red).
  const authUnavailable = useState<boolean>('auth_unavailable', () => false)
  // Momento del último intento de /api/auth/me (para no martillar la DB).
  const lastFetchAt = useState<number>('auth_last_fetch_at', () => 0)
  const isAuthenticated = computed(() => !!user.value)

  // Normaliza el rol a su nombre canónico. El backend siempre lo envía.
  const formatUser = (userData: any): AuthUser => {
    return {
      ...userData,
      role: normalizeRole(userData.role)
    }
  }

  const login = async (credentials: LoginDTO) => {
    const response = await $fetch<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: credentials
    })

    if (response.success && response.user) {
      user.value = formatUser(response.user)
      authUnavailable.value = false
      isLoaded.value = true
    }

    return response
  }

  /**
   * Obtiene el usuario actual.
   *
   * - 401/403: no hay sesión. Se limpia el usuario y se marca `isLoaded`.
   * - 5xx/red: fallo transitorio. NO se limpia el usuario, NO se marca
   *   `isLoaded` y se activa `authUnavailable` para que la navegación
   *   muestre un 503 reintentable en vez de expulsar al login.
   */
  const fetchUser = async (options: { retries?: number } = {}) => {
    if (isLoaded.value) return user.value

    const retries = options.retries ?? 0

    for (let attempt = 0; attempt <= retries; attempt++) {
      lastFetchAt.value = Date.now()

      try {
        // En SSR hay que reenviar la cookie de la request original.
        // En cliente, $fetch ya envía las cookies del mismo origen.
        const headers = import.meta.server
          ? (useRequestHeaders(['cookie']) as Record<string, string>)
          : undefined

        const response = await $fetch<{ success: boolean; user: AuthUser }>(
          '/api/auth/me',
          { headers }
        )

        authUnavailable.value = false
        user.value =
          response?.success && response?.user
            ? formatUser(response.user)
            : null
        isLoaded.value = true

        return user.value
      } catch (error: any) {
        const status =
          error?.statusCode ?? error?.response?.status ?? error?.status ?? 0

        // Sesión inexistente/expirada: sí corresponde desloguear.
        if (status === 401 || status === 403) {
          authUnavailable.value = false
          user.value = null
          isLoaded.value = true
          return null
        }

        // Error transitorio: reintentar si quedan intentos.
        if (attempt < retries) {
          await sleep(250 * (attempt + 1))
          continue
        }

        // Sin más intentos: conservar el usuario en memoria (si lo había)
        // y dejar `isLoaded` en false para reintentar en la próxima navegación.
        authUnavailable.value = true
        return user.value
      }
    }

    return user.value
  }

  /**
   * Garantiza que el estado de auth esté resuelto antes de decidir una
   * navegación. Evita repetir la consulta si el último intento falló
   * hace muy poco (cooldown), para no saturar una DB caída.
   */
  const ensureAuth = async (
    options: { retries?: number; cooldownMs?: number } = {}
  ): Promise<AuthState> => {
    const cooldownMs = options.cooldownMs ?? 5_000

    if (!isLoaded.value) {
      const recentlyFailed =
        authUnavailable.value && Date.now() - lastFetchAt.value < cooldownMs

      if (!recentlyFailed) {
        await fetchUser({ retries: options.retries ?? 1 })
      }
    }

    if (user.value) return 'ok'
    if (!isLoaded.value && authUnavailable.value) return 'unavailable'
    return 'unauthenticated'
  }

  const logout = async () => {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch (error) {
      console.error('Error al cerrar sesión:', error)
    } finally {
      user.value = null
      isLoaded.value = false
      authUnavailable.value = false
      navigateTo('/login')
    }
  }

  return {
    user,
    isLoaded,
    authUnavailable,
    isAuthenticated,
    login,
    logout,
    fetchUser,
    ensureAuth
  }
}
