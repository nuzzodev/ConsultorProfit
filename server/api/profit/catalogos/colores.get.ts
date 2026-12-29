import { requireAuth } from '../../../utils/guard'
import { profitService } from '../../../services/profitService'
import { memoryCache } from '../../../utils/cache'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede ver los colores
    requireAuth(event)
    
    // ✅ Caché por 30 minutos
    const colores = await memoryCache.getOrSet(
      'catalogos:colores',
      1800,
      () => profitService.getColores()
    )
    
    return {
      success: true,
      data: colores,
      timestamp: new Date().toISOString()
    }
  } catch (error: any) {
    console.error('Error al obtener colores:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener colores')
  }
})