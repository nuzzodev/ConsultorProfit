import { requireAuth } from '../../../utils/guard'
import { profitService } from '../../../services/profitService'
import { memoryCache } from '../../../utils/cache'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede ver las categorías
    requireAuth(event)
    
    // ✅ Caché por 30 minutos
    const categorias = await memoryCache.getOrSet(
      'catalogos:categorias',
      1800,
      () => profitService.getCategorias()
    )
    
    return {
      success: true,
      data: categorias,
      timestamp: new Date().toISOString()
    }
  } catch (error: any) {
    console.error('Error al obtener categorías:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener categorías')
  }
})