// app/composables/useTheme.ts
type Theme = 'light' | 'dark'

const STORAGE_KEY = 'consultor-theme'
const COOKIE_KEY = 'consultor-theme'

const isTheme = (value: unknown): value is Theme =>
  value === 'light' || value === 'dark'

export const useTheme = () => {
  // Cookie SSR-safe: permite renderizar el atributo correcto desde el servidor
  const cookie = useCookie<Theme>(COOKIE_KEY, {
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
    default: () => 'light'
  })

  // Estado compartido (SSR-safe con useState de Nuxt)
  const theme = useState<Theme>('theme', () =>
    isTheme(cookie.value) ? cookie.value : 'light'
  )

  /**
   * Aplica el tema al <html>, a la cookie y a localStorage.
   */
  const apply = (value: Theme) => {
    theme.value = value
    cookie.value = value

    if (import.meta.client) {
      document.documentElement.setAttribute('data-bs-theme', value)
      try {
        localStorage.setItem(STORAGE_KEY, value)
      } catch {
        // localStorage puede fallar en modo incógnito o si está lleno
      }
    }
  }

  /**
   * Alterna entre light y dark
   */
  const toggle = () => {
    apply(theme.value === 'dark' ? 'light' : 'dark')
  }

  /**
   * Fija un tema específico
   */
  const setTheme = (value: Theme) => {
    apply(value)
  }

  /**
   * Sincroniza el estado reactivo con el DOM al montar.
   * El script inline del <head> ya aplicó el atributo correcto,
   * aquí solo leemos ese valor para que el composable esté en sync.
   */
  const syncFromDom = () => {
    if (import.meta.client) {
      const current = document.documentElement.getAttribute('data-bs-theme')
      if (isTheme(current)) {
        theme.value = current
        cookie.value = current
      }
    }
  }

  return {
    theme: readonly(theme),
    toggle,
    setTheme,
    syncFromDom
  }
}
