import { requirePermission } from '../../utils/guard'
import { userService } from '../../services/userService'
import { Errors, AppError } from '../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores pueden ver la lista de usuarios
    requirePermission(event, 'users:manage')

    const query = getQuery(event)

    // Parsear y sanitizar parámetros (el service vuelve a sanitizar)
    const page = Number(query.page) || 1
    const pageSize = Number(query.pageSize) || 10
    const sortBy = typeof query.sortBy === 'string' ? query.sortBy : undefined
    const sortDir =
      query.sortDir === 'desc' ? 'desc' : query.sortDir === 'asc' ? 'asc' : undefined
    const search = typeof query.search === 'string' ? query.search : undefined

    const result = await userService.getUsersPaginated({
      page,
      pageSize,
      sortBy,
      sortDir,
      search
    })

    return {
      success: true,
      data: result.items,
      pagination: result.pagination
    }
  } catch (error: any) {
    // 401/403 son parte del flujo normal: no ensuciar el log.
    if (error?.statusCode && error.statusCode < 500) throw error

    console.error('Error al obtener usuarios:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al obtener usuarios')
  }
})