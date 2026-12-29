import { requireAuth } from '../../../../utils/guard'
import { profitService } from '../../../../services/profitService'
import { Errors, AppError } from '../../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede consultar stock
    requireAuth(event)
    
    // Obtener parámetro de ruta y consultar stock
    const coArt = getRouterParam(event, 'coArt')
    
    if (!coArt) {
      throw Errors.validation('Código de artículo requerido', {
        field: 'coArt',
        received: coArt
      })
    }
    
    const stock = await profitService.getStockArticulo(coArt)
    
    if (!stock || stock.length === 0) {
      throw Errors.notFound(`Stock para el artículo ${coArt}`)
    }
    
    return {
      success: true,
      data: stock
    }
  } catch (error: any) {
    console.error('Error al obtener stock del artículo:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error interno al consultar el stock')
  }
})