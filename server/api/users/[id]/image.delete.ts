import { requireAuth } from './../../../utils/guard'
import { ROLES } from '../../../../shared/types/role'
import { userService } from './../../../services/userService'
import { deleteFileIfExists } from './../../../utils/fileStorage'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    const currentUser = requireAuth(event)

    const id = Number(getRouterParam(event, 'id'))
    if (!id || Number.isNaN(id)) {
      throw Errors.validation('ID de usuario inválido', { field: 'id' })
    }

    const isSelf = currentUser.id === id
    const isAdmin = currentUser.role === ROLES.ADMIN
    if (!isSelf && !isAdmin) {
      throw Errors.forbidden('Solo podés cambiar tu propia foto')
    }

    // Lanza 404 si el usuario no existe
    const user = await userService.getUserById(id)

    if (!user.imgUrl) {
      throw Errors.notFound(`El usuario ${id} no tiene imagen`)
    }

    await deleteFileIfExists('users', user.imgUrl)
    await userService.setUserImage(id, null)

    return { success: true, data: { id, imgUrl: null } }
  } catch (error: any) {
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    console.error('Error al eliminar imagen de usuario:', error)
    throw Errors.internal('Error al eliminar imagen del usuario')
  }
})