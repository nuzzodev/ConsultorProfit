import { timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcrypt'
import { localDb } from '../../utils/localDb'
import { users } from '../../database/schemaLocal'
import { sessionService } from '../../services/sessionService'
import { Errors, AppError, isDbUnavailable } from '../../utils/errors'
import { validateString } from '../../utils/validation'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const config = useRuntimeConfig(event)

    const idCard = validateString(body.idCard, 20, 'Cédula')
    const recoverCode = validateString(body.recoverCode, 100, 'Código de recuperación')
    const newPassword = validateString(body.newPassword, 100, 'Nueva contraseña')

    // Validaciones básicas
    if (!idCard || !recoverCode || !newPassword) {
      throw Errors.validation('Todos los campos son requeridos', {
        fields: {
          idCard: !idCard,
          recoverCode: !recoverCode,
          newPassword: !newPassword
        }
      })
    }

    // Validar código de recuperación
    const userRecoverCode = config.userRecoverCode

    if (!userRecoverCode) {
      console.error('USER_RECOVER_CODE no está configurado')
      throw Errors.internal('Error de configuración del servidor')
    }

    // Comparación en tiempo constante para no filtrar el código por timing.
    const provided = Buffer.from(String(recoverCode).trim())
    const expected = Buffer.from(String(userRecoverCode).trim())
    const matches =
      provided.length === expected.length && timingSafeEqual(provided, expected)

    if (!matches) {
      throw Errors.unauthorized('Código de recuperación inválido')
    }

    // Validar formato de cédula (V- o E-)
    if (!/^[VE]-\d{7,8}$/.test(idCard)) {
      throw Errors.validation('Formato de cédula inválido', {
        field: 'idCard',
        expected: 'V-12345678 o E-12345678',
        received: idCard
      })
    }

    // Validar la nueva contraseña
    if (newPassword.length < 6) {
      throw Errors.validation('La contraseña debe tener mínimo 6 caracteres', {
        field: 'newPassword',
        minLength: 6,
        actualLength: newPassword.length
      })
    }

    // Verificar si el usuario existe
    const [existingUser] = await localDb
      .select()
      .from(users)
      .where(eq(users.idCard, idCard))
      .limit(1)

    if (!existingUser) {
      throw Errors.notFound('Usuario con esta cédula')
    }

    // Validar que el usuario esté activo / aprobado
    if (!existingUser.isActive) {
      throw Errors.forbidden('El usuario se encuentra inactivo o pendiente de aprobación')
    }

    // Encriptar la nueva contraseña
    const saltRounds = 10
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds)

    // Actualizar la contraseña y la fecha de modificación en la base de datos
    await localDb
      .update(users)
      .set({
        password: hashedPassword,
        updatedAt: new Date()
      })
      .where(eq(users.idCard, idCard))

    // Un reset de contraseña debe cerrar todas las sesiones existentes.
    // Antes quedaban vivas hasta 12 horas después del cambio.
    await sessionService.destroyAllUserSessions(existingUser.id)

    return {
      success: true,
      message: 'Contraseña restablecida correctamente'
    }
  } catch (error: any) {
    const statusCode = error?.statusCode

    // 4xx son parte del flujo normal: no ensuciar el log.
    if (!statusCode || statusCode >= 500) {
      console.error('Error en recuperación de contraseña:', error)
    }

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

    // Normalizar AppError a H3Error para que Nitro no lo sanitice en producción.
    if (error instanceof AppError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.message,
        data: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      })
    }

    // Si ya es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }

    // Error genérico
    throw Errors.internal('Error interno al restablecer la contraseña')
  }
})
