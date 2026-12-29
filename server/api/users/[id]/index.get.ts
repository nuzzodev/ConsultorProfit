import { requirePermission } from '../../../utils/guard'
import { userService } from '../../../services/userService'
import { validateId } from '../../../utils/validation'
import { Errors, AppError } from '../../../utils/errors'
import type { SafeUser, ApiResponse } from '../../../../shared/types'

export default defineEventHandler(async (event): Promise<ApiResponse<SafeUser>> => {
  try {
    // Solo administradores pueden ver usuarios específicos
    requirePermission(event, 'users:manage')

    const idParam = getRouterParam(event, 'id')

    if (!idParam) {
      throw Errors.validation('ID no proporcionado', {
        field: 'id',
        received: idParam
      })
    }

    const userId = validateId(idParam, 'ID de usuario')

    // El service lanza 404 si no existe
    const user = await userService.getUserById(userId)

    return {
      success: true,
      data: user as SafeUser
    }
  } catch (error: any) {
    console.error('Error al obtener usuario:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al obtener usuario')
  }
})