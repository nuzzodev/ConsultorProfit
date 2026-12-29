import { requireAuth } from '../../utils/guard'
import { localDb } from '../../utils/localDb'
import { roles } from '../../database/schemaLocal'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Cualquier usuario autenticado puede ver los roles disponibles
    requireAuth(event)
    
    const allRoles = await localDb
      .select({
        id: roles.id,
        name: roles.name,
      })
      .from(roles)
      .orderBy(roles.id)
    
    return {
      success: true,
      data: allRoles
    }
    
  } catch (error: any) {
    console.error('Error al obtener roles:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener roles')
  }
})