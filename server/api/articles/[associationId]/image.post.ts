import { requirePermission } from './../../../utils/guard'
import { localArticleService } from './../../../services/localArticleService'
import {
  validateExtension, validateSize, saveFile, deleteFileIfExists
} from './../../../utils/fileStorage'
import { Errors, AppError } from './../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    requirePermission(event, 'products:price:edit')

    const associationId = getRouterParam(event, 'associationId')
    if (!associationId) {
      throw Errors.validation('Código de artículo requerido', { field: 'associationId' })
    }

    // Verificar que el artículo exista (y traer imgUrl actual)
    const article = await localArticleService.getArticleByAssociationId(associationId)
    if (!article) {
      throw Errors.notFound(`Precio para el artículo ${associationId}`)
    }

    // Leer multipart
    const form = await readMultipartFormData(event)
    if (!form?.length) {
      throw Errors.badRequest('No se recibió ningún archivo')
    }

    const filePart = form.find(p => p.name === 'image')
    if (!filePart || !filePart.data) {
      throw Errors.badRequest('Campo "image" requerido en el formulario')
    }

    // Validar
    const ext = validateExtension(filePart.filename || '')
    validateSize(filePart.data)

    // Borrar imagen vieja si existía
    const oldFilename = article.imgUrl
    if (oldFilename) {
      await deleteFileIfExists('articles', oldFilename)
    }

    // Guardar nueva
    const newFilename = await saveFile('articles', associationId, ext, filePart.data)

    // Persistir en DB + invalidar caché
    await localArticleService.setArticleImage(associationId, newFilename)

    return {
      success: true,
      data: { associationId, imgUrl: newFilename }
    }
  } catch (error: any) {
    console.error('Error al subir imagen de artículo:', error)
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    throw Errors.internal('Error al subir imagen del artículo')
  }
})