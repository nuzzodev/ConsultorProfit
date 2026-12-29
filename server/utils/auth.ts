// server/utils/auth.ts
import bcrypt from 'bcrypt'
import { localDb } from './localDb'
import { users, roles } from '../database/schemaLocal'
import { eq } from 'drizzle-orm'
import type { AuthUser } from '~~/shared/types/auth'
import { normalizeRole } from '~~/shared/types/role'
import {
  DEFAULT_FONT_SIZE,
  isFontSize
} from '~~/shared/utils/fontSize'
import { sessionService } from '../services/sessionService'

// Verificar credenciales
export async function verifyCredentials(idCard: string, password: string): Promise<AuthUser | null> {
  const [user] = await localDb
    .select({
      id: users.id,
      name: users.name,
      lastName: users.lastName,
      idCard: users.idCard,
      password: users.password,
      roleId: users.roleId,
      role: roles.name,
      imgUrl: users.imgUrl,
      fontSize: users.fontSize,
      isActive: users.isActive
    })
    .from(users)
    .leftJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.idCard, idCard))
    .limit(1)

  if (!user) return null

  const isValid = await bcrypt.compare(password, user.password)
  if (!isValid) return null

  // No devolver la contraseña y normalizar rol / preferencia de texto
  const { password: _, ...safeUser } = user
  return {
    ...safeUser,
    role: normalizeRole(safeUser.role),
    fontSize: isFontSize(safeUser.fontSize)
      ? safeUser.fontSize
      : DEFAULT_FONT_SIZE
  } as AuthUser
}

// Obtener usuario por ID
export async function getUserById(userId: number): Promise<AuthUser | null> {
  const [user] = await localDb
    .select({
      id: users.id,
      name: users.name,
      lastName: users.lastName,
      idCard: users.idCard,
      roleId: users.roleId,
      role: roles.name,
      imgUrl: users.imgUrl,
      fontSize: users.fontSize,
      isActive: users.isActive
    })
    .from(users)
    .leftJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, userId))
    .limit(1)

  return user
    ? ({
        ...user,
        role: normalizeRole(user.role),
        fontSize: isFontSize(user.fontSize) ? user.fontSize : DEFAULT_FONT_SIZE
      } as AuthUser)
    : null
}

/**
 * Destruir todas las sesiones de un usuario.
 *
 * Delega en sessionService para invalidar también la caché en memoria
 * (si no, un token recién revocado seguiría sirviendo unos segundos).
 */
export async function destroyUserSessions(userId: number): Promise<void> {
  await sessionService.destroyAllUserSessions(userId)
}
