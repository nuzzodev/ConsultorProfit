// shared/types/user.ts

import type { RoleName } from './role'

// Roles disponibles en el sistema (alias del nombre canónico)
export type UserRole = RoleName

// Usuario básico (como está en la DB)
export interface User {
  id: number
  name: string
  lastName: string
  idCard: string
  password: string
  roleId: number
}

// Usuario sin campos sensibles (para respuestas API)
// Refleja exactamente lo que devuelve USER_SELECT en usersRepo
export interface SafeUser {
  id: number
  name: string
  lastName: string
  idCard: string
  roleId: number
  roleName: string
  isActive: boolean
  imgUrl: string | null
  createdAt: string | Date
  updatedAt: string | Date
}

// DTO para crear usuario
export interface CreateUserDTO {
  name: string
  lastName: string
  idCard: string
  password: string
  roleId: number
}

// DTO para actualizar usuario
export interface UpdateUserDTO {
  name?: string
  lastName?: string
  idCard?: string
  password?: string
  roleId?: number
}
