import { requirePermission } from '../../utils/guard'
import { localDb } from '../../utils/localDb'
import { audit, users } from '../../database/schemaLocal'
import { desc, eq } from 'drizzle-orm'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores pueden ver la auditoría
    requirePermission(event, 'audit:view')
    
    // Obtener parámetros de consulta opcionales
    const query = getQuery(event)
    const limit = Math.min(500, Number(query.limit) || 100)
    
    const registros = await localDb
      .select({
        id: audit.id,
        method: audit.method,
        path: audit.path,
        ip: audit.ip,
        originType: audit.originType,
        statusCode: audit.statusCode,
        createdAt: audit.createdAt,
        user: {
          id: users.id,
          name: users.name,
          lastName: users.lastName,
          idCard: users.idCard
        }
      })
      .from(audit)
      .leftJoin(users, eq(audit.userId, users.id))
      .orderBy(desc(audit.createdAt))
      .limit(limit)
    
    return {
      success: true,
      data: registros,
      total: registros.length
    }
    
  } catch (error: any) {
    console.error('Error al obtener auditoría:', error)
    
    // Si ya es AppError, relanzarlo directamente
    if (error instanceof AppError) {
      throw error
    }
    
    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }
    
    // Error genérico
    throw Errors.internal('Error al obtener auditoría')
  }
})