import { requirePermission } from '../../utils/guard'
import { localArticleService } from '../../services/localArticleService'
import { validatePrice, validateString, validateMajorPrice } from '../../utils/validation'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    const user = requirePermission(event, 'products:price:edit')

    const body = await readBody(event)

    const associationId = validateString(body.associationId, 50, 'associationId')
    const price = validatePrice(body.price)
    const majorPrice = validateMajorPrice(body.majorPrice)
    // ✅ NUEVO: costo opcional, misma validación que majorPrice (>= 0, numérico)
    const cost = validateMajorPrice(body.cost)

    if (!associationId) {
      throw Errors.validation('El código de artículo es requerido', {
        field: 'associationId',
        received: body.associationId
      })
    }

    const article = await localArticleService.createArticle({
      associationId,
      price: Number(price),
      majorPrice: majorPrice != null ? Number(majorPrice) : null,
      cost: cost != null ? Number(cost) : null,   // ✅ NUEVO
      lastModBy: user.id
    })

    return {
      success: true,
      data: article,
      message: 'Precio creado correctamente'
    }
  } catch (error: any) {
    console.error('Error al crear artículo:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al crear artículo')
  }
})