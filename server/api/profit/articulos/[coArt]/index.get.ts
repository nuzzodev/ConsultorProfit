import { requireAuth } from '../../../../utils/guard'
import { profitService } from '../../../../services/profitService'
import { Errors, AppError } from '../../../../utils/errors'
import { sanitizeArticulo } from '../../../../utils/visibility'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede ver artículos,
    // pero los campos económicos se filtran según su rol.
    const user = requireAuth(event)

    // La respuesta cambia según el rol (precios/costos): no cachear.
    setHeader(event, 'Cache-Control', 'private, no-store, max-age=0')
    
    // Obtener parámetro de ruta y consultar el artículo
    const coArt = getRouterParam(event, 'coArt')
    
    if (!coArt) {
      throw Errors.validation('Código de artículo requerido', {
        field: 'coArt',
        received: coArt
      })
    }
    
    const articulo = await profitService.getArticuloConPrecio(coArt)
    
    if (!articulo) {
      throw Errors.notFound(`Artículo ${coArt}`)
    }
    
    return {
      success: true,
      data: sanitizeArticulo(articulo, user)
    }
  } catch (error: any) {
    console.error('Error al obtener detalle del artículo:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error interno al consultar el artículo')
  }
})