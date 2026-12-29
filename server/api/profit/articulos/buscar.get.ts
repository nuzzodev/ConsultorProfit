import { requireAuth } from '../../../utils/guard'
import { profitService } from '../../../services/profitService'
import type { ArticuloFiltros } from '../../../database/schemaProfit'
import { Errors, AppError } from '../../../utils/errors'
import { sanitizeArticulos } from '../../../utils/visibility'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede buscar artículos,
    // pero los campos económicos se filtran según su rol.
    const user = requireAuth(event)

    // La respuesta cambia según el rol (precios/costos): no cachear.
    setHeader(event, 'Cache-Control', 'private, no-store, max-age=0')
    
    const query = getQuery(event)
    
    const filtros: ArticuloFiltros = {
      busqueda: (query.busqueda as string) || '',
      linea: (query.linea as string) || '',
      sublinea: (query.sublinea as string) || '',
      color: (query.color as string) || '',
      categoria: (query.categoria as string) || '',
      almacen: (query.almacen as string) || '',
      soloConStock: query.soloConStock !== 'false',
      pagina: Number(query.pagina) || 1,
      porPagina: Number(query.porPagina) || 20,
      ordenarPor: (query.ordenarPor as string) || 'art_des',
      direccionOrden: (query.direccionOrden as 'ASC' | 'DESC') || 'ASC',
    }
    
    const resultado = await profitService.buscarArticulos(filtros)
    
    // ✅ Filtro defensivo: eliminar artículos sin co_art válido
    const dataFiltrada = (resultado.data || []).filter(art => {
      if (!art) return false
      if (art.co_art == null) return false
      return String(art.co_art).trim() !== ''
    })
    
    // Log si se filtraron resultados
    const descartados = (resultado.data?.length || 0) - dataFiltrada.length
    if (descartados > 0) {
      console.warn(`[buscar.get] ${descartados} artículo(s) descartado(s) en respuesta`)
    }
    
    return {
      success: true,
      data: sanitizeArticulos(dataFiltrada, user),
      paginacion: resultado.paginacion
    }
  } catch (error: any) {
    // 401/403 son parte del flujo normal: no ensuciar el log.
    if (error?.statusCode && error.statusCode < 500) {
      throw error
    }

    console.error('Error en búsqueda de artículos:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error interno al buscar artículos')
  }
})