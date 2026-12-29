// app/composables/useFontSize.ts
import {
  DEFAULT_FONT_SIZE,
  FONT_SIZE_OPTIONS,
  getFontSizeScale,
  isFontSize,
  type FontSize
} from '~~/shared/utils/fontSize'

const STORAGE_KEY = 'consultor-font-size'
const COOKIE_KEY = 'consultor-font-size'

/**
 * Preferencia de tamaño de texto.
 *
 * La fuente de verdad es la base de datos (AuthUser.fontSize); la cookie y
 * localStorage solo evitan el "flash" inicial y permiten SSR con el valor
 * correcto cuando el usuario ya eligió una preferencia en este dispositivo.
 *
 * La cookie la escriben los endpoints de login y preferencias (una sola vez
 * por respuesta). Este composable solo la lee: si varios componentes la
 * escribieran durante SSR, Nuxt emitiría escrituras conflictivas.
 */
export const useFontSize = () => {
  const { user } = useAuth()

  const cookie = useCookie<FontSize | null>(COOKIE_KEY, {
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 365,
    default: () => null,
    readonly: true
  })

  const fontSize = useState<FontSize>('font_size', () => {
    const fromUser = user.value?.fontSize
    if (isFontSize(fromUser)) return fromUser
    if (isFontSize(cookie.value)) return cookie.value
    return DEFAULT_FONT_SIZE
  })

  const scale = computed(() => getFontSizeScale(fontSize.value))

  const apply = (value: FontSize) => {
    fontSize.value = value
    cookie.value = value

    if (import.meta.client) {
      try {
        localStorage.setItem(STORAGE_KEY, value)
      } catch {
        // localStorage puede fallar en modo incógnito o estar lleno.
      }
    }
  }

  /** Sincroniza el estado con el valor que viene del usuario autenticado. */
  const syncFromUser = (value: unknown) => {
    if (!isFontSize(value)) return
    if (fontSize.value !== value) apply(value)
    else cookie.value = value
  }

  return {
    fontSize: readonly(fontSize),
    scale,
    options: FONT_SIZE_OPTIONS,
    apply,
    syncFromUser
  }
}
