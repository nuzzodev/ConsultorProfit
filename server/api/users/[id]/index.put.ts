import { requirePermission } from '../../../utils/guard'
import { userService } from '../../../services/userService'
import { validateId } from '../../../utils/validation'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores pueden editar usuarios
    requirePermission(event, 'users:manage')

    const idParam = getRouterParam(event, 'id')

    if (!idParam) {
      throw Errors.validation('ID no proporcionado', {
        field: 'id',
        received: idParam
      })
    }

    const userId = validateId(idParam, 'ID de usuario')

    const body = await readBody(event)

    if (!body || Object.keys(body).length === 0) {
      throw Errors.validation('No se proporcionaron datos para actualizar', {
        received: body
      })
    }

    // Lanza 404 si no existe
    const existingUser = await userService.getUserById(userId)

    // El service aplica la regla: no se puede cambiar el rol si el objetivo es Admin
    const updatedUser = await userService.updateUser(userId, body, existingUser)

    return {
      success: true,
      message: 'Usuario actualizado correctamente',
      data: updatedUser
    }
  } catch (error: any) {
    console.error('Error al actualizar usuario:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al actualizar usuario')
  }
})