import { requireAuth } from '../../utils/guard'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // El middleware ya validó la sesión y asignó el usuario al contexto
    const user = requireAuth(event)

    // El rol/permisos pueden cambiar: no servir una sesión cacheada.
    setHeader(event, 'Cache-Control', 'private, no-store, max-age=0')
    
    return {
      success: true,
      user
    }
  } catch (error: any) {
    const statusCode = error?.statusCode

    // 401/403 son parte del flujo normal (usuario sin sesión) y 503 es un
    // fallo transitorio de la DB que el cliente reintenta: no ensuciar el
    // log con un stack trace por cada request.
    if (statusCode && (statusCode < 500 || statusCode === 503)) {
      throw error
    }

    console.error('Error al obtener información del usuario:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener información del usuario')
  }
})
