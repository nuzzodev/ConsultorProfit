import { requirePermission } from '../../../utils/guard'
import { normalizeRole, ROLES } from '../../../../shared/types/role'
import { userService } from '../../../services/userService'
import { validateId } from '../../../utils/validation'
import { destroyUserSessions } from '../../../utils/auth'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores pueden desactivar usuarios
    const currentUser = requirePermission(event, 'users:manage')

    const targetIdParam = getRouterParam(event, 'id')

    if (!targetIdParam) {
      throw Errors.validation('ID no proporcionado', {
        field: 'id',
        received: targetIdParam
      })
    }

    const targetId = validateId(targetIdParam, 'ID de usuario')

    // No puedes desactivarte a ti mismo
    if (currentUser.id === targetId) {
      throw Errors.forbidden('Acción no permitida: No puedes desactivar tu propia cuenta')
    }

    // Lanza 404 si no existe
    const existingUser = await userService.getUserById(targetId)

    // No se puede desactivar a un Administrador
    if (normalizeRole(existingUser.roleName) === ROLES.ADMIN) {
      throw Errors.forbidden('Acción no permitida: No se puede desactivar a un usuario Administrador')
    }

    // Idempotencia: si ya está desactivado, 400
    if (!existingUser.isActive) {
      throw Errors.badRequest('El usuario ya está desactivado')
    }

    const updatedUser = await userService.setUserActive(targetId, false)

    // Destruir todas las sesiones activas del usuario desactivado
    await destroyUserSessions(targetId)

    return {
      success: true,
      message: 'Usuario desactivado correctamente',
      data: updatedUser
    }
  } catch (error: any) {
    console.error('Error al desactivar usuario:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al procesar la solicitud')
  }
})