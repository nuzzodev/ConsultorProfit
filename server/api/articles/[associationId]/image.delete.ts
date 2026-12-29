import { requirePermission } from './../../../utils/guard'
import { localArticleService } from './../../../services/localArticleService'
import { deleteFileIfExists } from './../../../utils/fileStorage'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    requirePermission(event, 'products:price:edit')

    const associationId = getRouterParam(event, 'associationId')
    if (!associationId) {
      throw Errors.validation('Código de artículo requerido', { field: 'associationId' })
    }

    // Lanza 404 si el artículo no existe
    const article = await localArticleService.getArticleByAssociationId(associationId)

    if (!article.imgUrl) {
      throw Errors.notFound(`El artículo ${associationId} no tiene imagen`)
    }

    await deleteFileIfExists('articles', article.imgUrl)
    await localArticleService.setArticleImage(associationId, null)

    return { success: true, data: { associationId, imgUrl: null } }
  } catch (error: any) {
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    console.error('Error al eliminar imagen de artículo:', error)
    throw Errors.internal('Error al eliminar imagen del artículo')
  }
})