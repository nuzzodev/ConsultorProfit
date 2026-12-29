import type { RoleName } from './role'
import type { FontSize } from '../utils/fontSize'

export interface LoginDTO {
  idCard: string
  password: string
}

export interface AuthUser {
  id: number
  name: string
  lastName: string
  idCard: string
  roleId: number
  /** Nombre canónico del rol. null si la DB tiene un rol desconocido. */
  role: RoleName | null
  imgUrl?: string | null
  /** Preferencia de tamaño de texto guardada en la cuenta. */
  fontSize: FontSize
  isActive: boolean
}

export interface AuthResponse {
  success: boolean
  message: string
  user?: AuthUser
}
