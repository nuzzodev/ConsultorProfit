import { requireAuth } from './../../../utils/guard'
import { userService } from './../../../services/userService'
import { getFileStream } from './../../../utils/fileStorage'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    requireAuth(event)

    const id = Number(getRouterParam(event, 'id'))
    if (!id || Number.isNaN(id)) {
      throw Errors.validation('ID de usuario inválido', { field: 'id' })
    }

    // Lanza 404 si el usuario no existe
    const user = await userService.getUserById(id)

    if (!user.imgUrl) {
      throw Errors.notFound(`El usuario ${id} no tiene imagen`)
    }

    const { stream, contentType, size } = await getFileStream('users', user.imgUrl)

    setHeader(event, 'Content-Type', contentType)
    setHeader(event, 'Content-Length', size)
    setHeader(event, 'Cache-Control', 'private, max-age=60')

    return stream
  } catch (error: any) {
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    console.error('Error al servir imagen de usuario:', error)
    throw Errors.internal('Error al obtener imagen del usuario')
  }
})