import { requirePermission } from '../../utils/guard'
import { consistencyService } from '../../services/consistencyService'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores
    requirePermission(event, 'consistency:manage')
    
    const status = await consistencyService.getStatus()
    
    return {
      success: true,
      data: status
    }
  } catch (error: any) {
    console.error('Error al obtener status:', error)
    
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    
    throw Errors.internal('Error al obtener status')
  }
})