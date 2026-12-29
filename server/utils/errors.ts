/**
 * Sistema centralizado de errores para la API
 */

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
    public details?: any
  ) {
    super(message)
    this.name = 'AppError'
  }
}

/**
 * Factory functions para crear errores comunes
 */
export const Errors = {
  /**
   * Error 400 - Bad Request
   */
  badRequest: (message: string, details?: any) => 
    new AppError(400, message, 'BAD_REQUEST', details),
  
  /**
   * Error 401 - Unauthorized
   */
  unauthorized: (message: string = 'No autenticado: Inicia sesión para continuar') => 
    new AppError(401, message, 'UNAUTHORIZED'),
  
  /**
   * Error 403 - Forbidden
   */
  forbidden: (message: string = 'No tienes permisos para realizar esta acción') => 
    new AppError(403, message, 'FORBIDDEN'),
  
  /**
   * Error 404 - Not Found
   */
  notFound: (resource: string) => 
    new AppError(404, `${resource} no encontrado`, 'NOT_FOUND'),
  
  /**
   * Error 409 - Conflict
   */
  conflict: (message: string) => 
    new AppError(409, message, 'CONFLICT'),
  
  /**
   * Error 422 - Validation Error
   */
  validation: (message: string, details?: any) => 
    new AppError(422, message, 'VALIDATION_ERROR', details),
  
  /**
   * Error 500 - Internal Server Error
   */
  internal: (message: string = 'Error interno del servidor') => 
    new AppError(500, message, 'INTERNAL')
}

/**
 * Códigos de PostgreSQL / pg / red que indican que la base no está
 * disponible de forma transitoria (no un error de datos del usuario).
 */
const DB_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  '08000', // connection_exception
  '08001', // sqlclient_unable_to_establish_sqlconnection
  '08003', // connection_does_not_exist
  '08004', // sqlserver_rejected_establishment_of_sqlconnection
  '08006', // connection_failure
  '53300', // too_many_connections
  '53400', // configuration_limit_exceeded
  '55P03', // lock_not_available
  '57P01', // admin_shutdown
  '57P02', // crash_shutdown
  '57P03'  // cannot_connect_now
])

export function isDbUnavailable(error: any): boolean {
  const seen = new Set<unknown>()

  /**
   * Drizzle envuelve los errores del driver en `DrizzleQueryError` y deja
   * el error real en `.cause`. También hay errores agregados (varias
   * conexiones fallidas) con `.errors`. Recorremos ambos para no quedarnos
   * con el mensaje genérico "Failed query" y devolver un 500 opaco.
   */
  const check = (value: any): boolean => {
    if (!value || typeof value !== 'object' || seen.has(value)) return false
    seen.add(value)

    if (typeof value.code === 'string' && DB_UNAVAILABLE_CODES.has(value.code)) {
      return true
    }

    const message = String(value.message || '')
    if (
      /timeout exceeded when trying to connect|connection terminated|connection refused|econnrefused|etimedout|too many clients|pool (?:is )?(?:closed|ended)|cannot connect now/i.test(
        message
      )
    ) {
      return true
    }

    if (Array.isArray(value.errors) && value.errors.some(check)) {
      return true
    }

    return check(value.cause)
  }

  return check(error)
}

/**
 * Helper para convertir cualquier error a AppError
 */
export function toAppError(error: any): AppError {
  // Si ya es AppError, devolverlo
  if (error instanceof AppError) {
    return error
  }
  
  // Si es un error de Nuxt/H3
  if (error?.statusCode) {
    return new AppError(
      error.statusCode,
      error.message || 'Error',
      error.code || 'UNKNOWN',
      error.data
    )
  }
  
  // Error genérico
  return Errors.internal()
}