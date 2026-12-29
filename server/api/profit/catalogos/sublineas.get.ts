import { requireAuth } from '../../../utils/guard'
import { profitService } from '../../../services/profitService'
import { memoryCache } from '../../../utils/cache'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede ver las sub-líneas
    requireAuth(event)
    
    const query = getQuery(event)
    const linea = query.linea as string | undefined
    
    // ✅ Caché por 30 minutos (con clave dinámica según línea)
    const cacheKey = linea ? `catalogos:sublineas:${linea}` : 'catalogos:sublineas:all'
    
    const sublineas = await memoryCache.getOrSet(
      cacheKey,
      1800,
      () => profitService.getSubLineas(linea)
    )
    
    return {
      success: true,
      data: sublineas,
      timestamp: new Date().toISOString()
    }
  } catch (error: any) {
    console.error('Error al obtener sub-líneas:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener sub-líneas')
  }
})