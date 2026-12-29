import { requireAuth } from './../../../utils/guard'
import { ROLES } from '../../../../shared/types/role'
import { userService } from './../../../services/userService'
import {
  validateExtension, validateSize, saveFile, deleteFileIfExists
} from './../../../utils/fileStorage'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    const currentUser = requireAuth(event)

    const idParam = getRouterParam(event, 'id')
    const id = Number(idParam)
    if (!id || Number.isNaN(id)) {
      throw Errors.validation('ID de usuario inválido', { field: 'id', received: idParam })
    }

    // Self o Admin
    const isSelf = currentUser.id === id
    const isAdmin = currentUser.role === ROLES.ADMIN
    if (!isSelf && !isAdmin) {
      throw Errors.forbidden('Solo podés cambiar tu propia foto')
    }

    // Lanza 404 si no existe
    const user = await userService.getUserById(id)

    const form = await readMultipartFormData(event)
    if (!form?.length) {
      throw Errors.badRequest('No se recibió ningún archivo')
    }

    const filePart = form.find(p => p.name === 'image')
    if (!filePart || !filePart.data) {
      throw Errors.badRequest('Campo "image" requerido en el formulario')
    }

    const ext = validateExtension(filePart.filename || '')
    validateSize(filePart.data)

    // Borrar vieja
    if (user.imgUrl) {
      await deleteFileIfExists('users', user.imgUrl)
    }

    // Guardar nueva con baseName = id
    const newFilename = await saveFile('users', String(id), ext, filePart.data)
    await userService.setUserImage(id, newFilename)

    return { success: true, data: { id, imgUrl: newFilename } }
  } catch (error: any) {
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    console.error('Error al subir imagen de usuario:', error)
    throw Errors.internal('Error al subir imagen del usuario')
  }
})