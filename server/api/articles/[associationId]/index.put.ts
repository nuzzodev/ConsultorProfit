import { requirePermission } from '../../../utils/guard'
import { localArticleService } from '../../../services/localArticleService'
import { validatePrice, validateMajorPrice } from '../../../utils/validation'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    const user = requirePermission(event, 'products:price:edit')

    const associationId = getRouterParam(event, 'associationId')

    if (!associationId) {
      throw Errors.validation('ID de asociación inválido', {
        field: 'associationId',
        received: associationId
      })
    }

    const body = await readBody(event)

    const price = validatePrice(body.price)
    const majorPrice = validateMajorPrice(body.majorPrice)
    // ✅ NUEVO: costo opcional
    const cost = validateMajorPrice(body.cost)

    const article = await localArticleService.updateArticleByAssociationId(
      associationId,
      {
        price: Number(price),
        majorPrice: majorPrice != null ? Number(majorPrice) : null,
        cost: cost != null ? Number(cost) : null,   // ✅ NUEVO
        lastModBy: user.id
      }
    )

    return {
      success: true,
      data: article,
      message: 'Precio actualizado exitosamente'
    }
  } catch (error: any) {
    console.error('Error al actualizar precio:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al actualizar precio')
  }
})