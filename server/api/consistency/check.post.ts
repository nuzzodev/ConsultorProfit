import { requirePermission } from '../../utils/guard'
import { consistencyService } from '../../services/consistencyService'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores
    requirePermission(event, 'consistency:manage')
    
    const report = await consistencyService.runVerification()
    
    return {
      success: true,
      data: report,
      message: `Verificación completada: ${report.orphans} huérfano(s) detectado(s)`
    }
  } catch (error: any) {
    console.error('Error en verificación de consistencia:', error)
    
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    
    throw Errors.internal('Error al verificar consistencia')
  }
})