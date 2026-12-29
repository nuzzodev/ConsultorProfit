import { AppError, toAppError } from '../utils/errors'

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('error', (error) => {
    const appError = toAppError(error)

    // Los 4xx son parte del flujo normal (sin sesión, sin permisos,
    // validaciones). Solo logueamos errores reales de servidor.
    if (appError.statusCode >= 500) {
      console.error('❌ Error capturado:', {
        statusCode: appError.statusCode,
        code: appError.code,
        message: appError.message,
        details: appError.details,
        timestamp: new Date().toISOString()
      })
    }
    
    return {
      success: false,
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details
      },
      timestamp: new Date().toISOString()
    }
  })
})