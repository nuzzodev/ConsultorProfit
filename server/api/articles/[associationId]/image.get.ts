import { requireAuth } from './../../../utils/guard'
import { localArticleService } from './../../../services/localArticleService'
import { getFileStream } from './../../../utils/fileStorage'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    requireAuth(event)

    const associationId = getRouterParam(event, 'associationId')
    if (!associationId) {
      throw Errors.validation('Código de artículo requerido', { field: 'associationId' })
    }

    // Lanza 404 si el artículo no existe
    const article = await localArticleService.getArticleByAssociationId(associationId)

    if (!article.imgUrl) {
      
      throw Errors.notFound(`Imagen del artículo ${associationId}`)
    }

    const { stream, contentType, size } = await getFileStream('articles', article.imgUrl)

    setHeader(event, 'Content-Type', contentType)
    setHeader(event, 'Content-Length', size)
    setHeader(event, 'Cache-Control', 'private, max-age=60')

    return stream
  } catch (error: any) {
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    console.error('Error al servir imagen de artículo:', error)
    throw Errors.internal('Error al obtener imagen del artículo')
  }
})