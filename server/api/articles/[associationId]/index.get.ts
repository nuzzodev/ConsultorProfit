/**
 * @deprecated
 * Este endpoint devuelve SOLO el registro local (precio mayorista, imgUrl, auditoría)
 * sin enriquecer con datos de Profit. Duplica parcialmente la información de:
 *   GET /api/profit/articulos/:coArt
 *
 * MIGRACIÓN: reemplazar en el frontend por el endpoint de Profit.
 * Se elimina cuando el frontend deje de consumirlo.
 */
import { requirePermission } from '../../../utils/guard'
import { localArticleService } from '../../../services/localArticleService'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Endpoint heredado: solo lo consume el flujo de edición de precios.
    requirePermission(event, 'products:price:edit')

    const associationId = getRouterParam(event, 'associationId')

    if (!associationId) {
      throw Errors.validation('Código de artículo requerido', {
        field: 'associationId',
        received: associationId
      })
    }

    const article = await localArticleService.getArticleByAssociationId(associationId)

    if (!article) {
      throw Errors.notFound(`Precio para el artículo ${associationId}`)
    }

    return {
      success: true,
      data: article
    }
  } catch (error: any) {
    console.error('Error al obtener artículo:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al obtener artículo')
  }
})