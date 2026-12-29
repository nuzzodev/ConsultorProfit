import { usersRepo, PaginationOptions } from '../repositories/local/usersRepo'
import { validateString, validateId } from '../utils/validation'
import { normalizeRole, ROLES } from '../../shared/types/role'

export class UserService {

  /**
   * Listado paginado sanitizado.
   */
  async getUsersPaginated(options: PaginationOptions = {}) {
    const page = Math.max(1, Number(options.page) || 1)
    const pageSize = Math.min(100, Math.max(1, Number(options.pageSize) || 10))
    const sortDir = options.sortDir === 'desc' ? 'desc' : 'asc'
    const search = options.search?.trim() || undefined

    const allowedSort = [
      'id',
      'name',
      'lastName',
      'idCard',
      'roleName',
      'isActive',
      'createdAt',
      'updatedAt'
    ]
    const sortBy = options.sortBy && allowedSort.includes(options.sortBy)
      ? options.sortBy
      : 'createdAt'

    return await usersRepo.getUsersPaginated({
      page,
      pageSize,
      sortBy,
      sortDir,
      search
    })
  }

  /**
   * Usuario por ID. Lanza 404 si no existe.
   */
  async getUserById(id: number) {
    const user = await usersRepo.getUserById(id)
    if (!user) {
      throw createError({ statusCode: 404, message: `Usuario ${id} no encontrado` })
    }
    return user
  }

  /**
   * Actualiza los campos mutables del usuario con validaciones.
   * `existingUser` es el resultado de getUserById (ya validado).
   */
  async updateUser(id: number, body: any, existingUser: any) {
  const updateData: Record<string, any> = {}

  if (body.name !== undefined) {
    const name = validateString(body.name, 100, 'Nombre')
    if (!name) {
      throw createError({ statusCode: 400, message: 'El nombre no puede estar vacío' })
    }
    updateData.name = name
  }

  if (body.lastName !== undefined) {
    const lastName = validateString(body.lastName, 100, 'Apellido')
    if (!lastName) {
      throw createError({ statusCode: 400, message: 'El apellido no puede estar vacío' })
    }
    updateData.lastName = lastName
  }

  if (body.idCard !== undefined) {
    const idCard = validateString(body.idCard, 20, 'Cédula')
    if (!idCard) {
      throw createError({ statusCode: 400, message: 'La cédula no puede estar vacía' })
    }
    updateData.idCard = idCard
  }

  // Regla: no se puede cambiar el rol si el usuario objetivo es Administrador
  if (body.roleId !== undefined) {
    const isTargetAdmin = normalizeRole(existingUser.roleName) === ROLES.ADMIN
    const isChangingRole = Number(body.roleId) !== existingUser.roleId

    if (isTargetAdmin && isChangingRole) {
      throw createError({
        statusCode: 403,
        message: 'Acción no permitida: No se puede cambiar el rol a un usuario Administrador'
      })
    }

    if (!isTargetAdmin) {
      updateData.roleId = validateId(body.roleId, 'Rol')
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw createError({ statusCode: 400, message: 'No hay campos válidos para actualizar' })
  }

  updateData.updatedAt = new Date()

  return await usersRepo.updateUser(id, updateData)
}

  /**
   * Activa o desactiva un usuario.
   * Reemplaza activateUser / deactivateUser.
   */
  async setUserActive(id: number, isActive: boolean) {
    const updated = await usersRepo.updateUser(id, {
      isActive,
      updatedAt: new Date()
    })
    if (!updated) {
      throw createError({ statusCode: 404, message: `Usuario ${id} no encontrado` })
    }
    return updated
  }

  /**
   * Asigna o limpia la imagen del usuario.
   * Pasar `null` para quitarla. Reemplaza setUserImage / clearUserImage.
   */
  async setUserImage(id: number, imgUrl: string | null) {
    const updated = await usersRepo.updateUser(id, {
      imgUrl,
      updatedAt: new Date()
    })
    if (!updated) {
      throw createError({ statusCode: 404, message: `Usuario ${id} no encontrado` })
    }
    return updated
  }
}

export const userService = new UserService()