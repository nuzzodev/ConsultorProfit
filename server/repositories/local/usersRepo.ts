import { localDb } from '../../utils/localDb'
import { users, roles } from '../../database/schemaLocal'
import { eq, sql, asc, desc, SQL } from 'drizzle-orm'

export interface PaginationOptions {
  page?: number
  pageSize?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  search?: string
}

/**
 * Campos estándar devueltos en listados y updates.
 * Centralizado para evitar duplicación y drift entre queries.
 */
const USER_SELECT = {
  id: users.id,
  name: users.name,
  lastName: users.lastName,
  idCard: users.idCard,
  roleId: users.roleId,
  roleName: roles.name,
  isActive: users.isActive,
  imgUrl: users.imgUrl,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt
} as const

export class UsersRepo {

  /**
   * Listado paginado con búsqueda opcional.
   * Única vía de lectura de listas (reemplaza a getAllUsers).
   */
  async getUsersPaginated(options: PaginationOptions = {}) {
    const page = Math.max(1, options.page ?? 1)
    const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 10))
    const offset = (page - 1) * pageSize
    const sortDir = options.sortDir === 'desc' ? desc : asc
    const search = options.search?.trim()

    const sortableColumns: Record<string, any> = {
      id: users.id,
      name: users.name,
      lastName: users.lastName,
      idCard: users.idCard,
      roleName: roles.name,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt
    }
    const sortColumn = sortableColumns[options.sortBy ?? 'createdAt'] ?? users.createdAt

    let whereClause: SQL | undefined
    if (search) {
      const like = `%${search}%`
      whereClause = sql`(
        ${users.name} LIKE ${like} OR
        ${users.lastName} LIKE ${like} OR
        ${users.idCard} LIKE ${like} OR
        ${roles.name} LIKE ${like}
      )`
    }

    const baseQuery = localDb
      .select(USER_SELECT)
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .$dynamic()

    if (whereClause) baseQuery.where(whereClause)

    const rows = await baseQuery
      .orderBy(sortDir(sortColumn))
      .limit(pageSize)
      .offset(offset)

    const countQuery = localDb
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .$dynamic()

    if (whereClause) countQuery.where(whereClause)

    const [{ count }] = await countQuery
    const total = Number(count) || 0
    const totalPages = Math.max(1, Math.ceil(total / pageSize))

    return {
      items: rows,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  }

  /**
   * Usuario por ID con su rol.
   * Única vía de lectura individual (cubre getBasicUserById y getUserImageName).
   */
  async getUserById(id: number) {
    const [user] = await localDb
      .select(USER_SELECT)
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, id))
      .limit(1)

    return user || null
  }

  /**
   * Update genérico. Cubre cualquier campo mutable incluyendo
   * isActive (activate/deactivate) e imgUrl (set/clear image).
   */
  async updateUser(id: number, updateData: Record<string, any>) {
    const [updatedUser] = await localDb
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning(USER_SELECT)

    return updatedUser || null
  }
}

export const usersRepo = new UsersRepo()