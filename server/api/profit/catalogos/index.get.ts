import { requireAuth } from '../../../utils/guard'
import { profitService } from '../../../services/profitService'
import { memoryCache } from '../../../utils/cache'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede ver los catálogos
    requireAuth(event)
    
    // ✅ Caché por 30 minutos (1800 segundos)
    const result = await memoryCache.getOrSet(
      'catalogos:all',
      1800,
      async () => {
        // Consultar catálogos en paralelo
        const [colores, categorias, lineas, sublineas, almacenes] = await Promise.all([
          profitService.getColores(),
          profitService.getCategorias(),
          profitService.getLineas(),
          profitService.getSubLineas(),
          profitService.getAlmacenes()
        ])
        
        return {
          colores,
          categorias,
          lineas,
          sublineas,
          almacenes
        }
      }
    )
    
    return {
      success: true,
      data: result,
      timestamp: new Date().toISOString(),
      cached: true // Indicar que puede venir de caché
    }
  } catch (error: any) {
    // 401/403 son parte del flujo normal: no ensuciar el log.
    if (error?.statusCode && error.statusCode < 500) {
      throw error
    }

    console.error('Error al obtener catálogos:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener catálogos')
  }
})