import { requirePermission } from '../../utils/guard'
import { consistencyService } from '../../services/consistencyService'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores
    requirePermission(event, 'consistency:manage')
    
    const query = getQuery(event)
    const pagina = Number(query.pagina) || 1
    const porPagina = Number(query.porPagina) || 20
    
    const resultado = await consistencyService.getOrphans(pagina, porPagina)
    
    return {
      success: true,
      ...resultado
    }
  } catch (error: any) {
    console.error('Error al obtener huérfanos:', error)
    
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    
    throw Errors.internal('Error al obtener huérfanos')
  }
})