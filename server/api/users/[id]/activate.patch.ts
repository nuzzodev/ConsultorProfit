import { requirePermission } from './../../../utils/guard'
import { userService } from './../../../services/userService'
import { validateId } from './../../../utils/validation'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores pueden activar usuarios
    requirePermission(event, 'users:manage')

    const idParam = getRouterParam(event, 'id')

    if (!idParam) {
      throw Errors.validation('ID no proporcionado', {
        field: 'id',
        received: idParam
      })
    }

    const userId = validateId(idParam, 'ID de usuario')

    // Lanza 404 si no existe
    const existingUser = await userService.getUserById(userId)

    // Idempotencia: si ya está activo, devolvemos el mismo shape
    if (existingUser.isActive) {
      return {
        success: true,
        message: 'El usuario ya se encuentra activo',
        data: existingUser
      }
    }

    const updatedUser = await userService.setUserActive(userId, true)

    return {
      success: true,
      message: 'Usuario activado correctamente',
      data: updatedUser
    }
  } catch (error: any) {
    console.error('Error al activar usuario:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al procesar la activación')
  }
})