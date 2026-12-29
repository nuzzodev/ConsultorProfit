// shared/types/role.ts
//
// FUENTE ÚNICA DE VERDAD DE LOS ROLES.
// Los roles se identifican por NOMBRE, nunca por ID numérico.
// El ID solo existe en la tabla `roles` de PostgreSQL para la relación
// users.role_id y no debe codificarse en la aplicación.

export const ROLES = {
  ADMIN: 'admin',
  VENDEDOR: 'vendedor',
  CONSULTOR: 'consultor',
  GESTOR: 'gestor',
  AUDITOR: 'auditor',
  CAJERO: 'cajero'
} as const

export type RoleName = typeof ROLES[keyof typeof ROLES]

export const ROLE_NAMES: readonly RoleName[] = Object.values(ROLES)

/** Registro tal como lo devuelve la tabla `roles`. */
export interface Role {
  id: number
  name: RoleName
}

/**
 * Normaliza un valor proveniente de la DB o de una respuesta externa.
 * Devuelve null si no corresponde a un rol conocido (fail-closed).
 */
export function normalizeRole(value: unknown): RoleName | null {
  if (typeof value !== 'string') return null

  const normalized = value.trim().toLowerCase()
  return isRoleName(normalized) ? normalized : null
}

export function isRoleName(value: unknown): value is RoleName {
  return typeof value === 'string' && (ROLE_NAMES as readonly string[]).includes(value)
}
