import { sessionService } from '../../services/sessionService'
import { AUTH_COOKIE_NAME, authCookieOptions } from '../../utils/authCookie'

export default defineEventHandler(async (event) => {
  const token = getCookie(event, AUTH_COOKIE_NAME)

  try {
    if (token) {
      await sessionService.destroySession(token)
    }
  } catch (error) {
    // Si la DB falla, el logout local debe funcionar igual: la cookie
    // se borra en el finally y el usuario no queda atrapado.
    console.error('Error al destruir la sesión en la base de datos:', error)
  } finally {
    deleteCookie(event, AUTH_COOKIE_NAME, authCookieOptions(event))
  }

  return {
    success: true,
    message: 'Sesión cerrada correctamente'
  }
})
