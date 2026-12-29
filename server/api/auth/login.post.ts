import { createError, setResponseHeader } from 'h3'
import { verifyCredentials } from '../../utils/auth'
import { sessionService } from '../../services/sessionService'
import { Errors, isDbUnavailable, toAppError } from '../../utils/errors'
import { validateString } from '../../utils/validation'
import { AUTH_COOKIE_NAME, authCookieOptions } from '../../utils/authCookie'
import { setFontSizeCookie } from '../../utils/fontSizeCookie'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    
    // Validar que se recibieron los campos necesarios
    const idCard = validateString(body.idCard, 20, 'Cédula')
    const password = validateString(body.password, 100, 'Contraseña')
    
    if (!idCard) {
      throw Errors.validation('Cédula es requerida', {
        field: 'idCard',
        received: body.idCard
      })
    }
    
    if (!password) {
      throw Errors.validation('Contraseña es requerida', {
        field: 'password',
        received: body.password
      })
    }
    
    // 1. Verificar credenciales
    const user = await verifyCredentials(idCard, password)
    
    if (!user) {
      throw Errors.unauthorized('Credenciales inválidas')
    }
    
    // 2. Verificar que el usuario esté activo
    if (!user.isActive) {
      throw Errors.forbidden('Tu cuenta está inactiva. Contacta al administrador')
    }
    
    // 3. Crear sesión real en la base de datos
    const token = await sessionService.createSession(user.id, {
      ip: event.node.req.socket.remoteAddress || 'unknown',
      userAgent: event.node.req.headers['user-agent'] || 'unknown'
    })
    
    // 4. Establecer cookie HTTP-only.
    //    `Secure` se activa solo sobre HTTPS; en HTTP el navegador la
    //    rechazaría y la sesión no funcionaría.
    const cookieOptions = authCookieOptions(event)

    if (process.env.NODE_ENV === 'production' && !cookieOptions.secure) {
      console.warn(
        '[auth] Login sobre HTTP: la cookie de sesión viaja sin Secure. ' +
          'Usa HTTPS o define AUTH_COOKIE_SECURE=false solo en una red interna.'
      )
    }

    setCookie(event, AUTH_COOKIE_NAME, token, {
      ...cookieOptions,
      maxAge: 60 * 60 * 12, // 12 horas en segundos
    })

    // La preferencia de texto viaja en su propia cookie para que el SSR
    // renderice el tamaño correcto desde el primer paint.
    setFontSizeCookie(event, user.fontSize)
    
    // 5. Devolver usuario (sin token, está en cookie)
    return {
      success: true,
      user: {
        id: user.id,
        name: user.name,
        lastName: user.lastName,
        idCard: user.idCard,
        roleId: user.roleId,
        role: user.role,
        fontSize: user.fontSize,
        isActive: user.isActive
      }
    }
  } catch (error: any) {
    const statusCode = error?.statusCode

    // 4xx son parte del flujo normal (credenciales inválidas, validación):
    // no ensuciar el log ni convertirlos en 500.
    if (!statusCode || statusCode >= 500) {
      console.error('Error en login:', error)
    }

    // PostgreSQL caído o pool agotado: es transitorio, no un 500 opaco.
    if (isDbUnavailable(error)) {
      setResponseHeader(event, 'Retry-After', '5')
      throw createError({
        statusCode: 503,
        statusMessage: 'Servicio temporalmente no disponible',
        data: {
          code: 'DB_UNAVAILABLE',
          message: 'No pudimos conectar con la base de datos. Reintentá en unos segundos.'
        }
      })
    }

    // Si ya es una instancia de H3Error lanzada con createError, la dejamos pasar
    if (error?.constructor?.name === 'H3Error' || error?.fatal !== undefined) {
      throw error
    }

    // Normalizar cualquier otro error (AppError o desconocido) a AppError
    const appError = toAppError(error)

    // Convertir a H3Error nativo para evitar la sanitización de Nitro en producción
    throw createError({
      statusCode: appError.statusCode,
      statusMessage: appError.message,
      data: {
        code: appError.code,
        message: appError.message,
        details: appError.details
      }
    })
  }
})