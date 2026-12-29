// shared/utils/permissions.ts
//
// FUENTE ÚNICA DE VERDAD DE LOS PERMISOS.
// Los endpoints del servidor y la UI deben consultar EXCLUSIVAMENTE
// estas funciones. No agregar mapas de roles/IDs en otros archivos.

import type { RoleName } from '../types/role'
import { normalizeRole } from '../types/role'

export type Permission =
  | 'users:manage'         // Gestionar usuarios
  | 'audit:view'           // Ver auditoría (hoy: solo admin)
  | 'dashboard:view'       // Ver panel de gestión
  | 'reports:sales:view'   // Procesar reportes de ventas
  | 'consistency:manage'   // Verificar consistencia contra el ERP
  | 'products:view'        // Ver artículos y stock
  | 'products:price'       // Ver precio DETAL
  | 'products:major:view'  // Ver precio MAYOR
  | 'products:price:edit'  // Editar precios, costos e imágenes
  | 'products:cost:view'   // Ver costos
  | 'products:export'      // Exportar reportes de artículos

export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  admin: [
    'users:manage',
    'audit:view',
    'dashboard:view',
    'reports:sales:view',
    'consistency:manage',
    'products:view',
    'products:price',
    'products:major:view',
    'products:price:edit',
    'products:cost:view',
    'products:export'
  ],
  vendedor: [
    'products:view',
    'products:price',
    'products:export'
  ],
  consultor: [
    'products:view'
  ],
  gestor: [
    'dashboard:view',
    'reports:sales:view',
    'products:view',
    'products:price',
    'products:major:view',
    'products:price:edit',
    'products:cost:view',
    'products:export'
  ],
  auditor: [
    'products:view',
    'products:price',
    'products:major:view',
    'products:cost:view',
    'products:export'
  ],
  cajero: [
    'products:view',
    'products:price',
    'products:major:view',
    'products:export'
  ]
}

/**
 * Verifica un permiso a partir del nombre de rol (string de la DB,
 * `user.role` del contexto o un valor desconocido). Fail-closed.
 */
export function hasPermission(
  role: RoleName | string | null | undefined,
  permission: Permission
): boolean {
  const normalized = normalizeRole(role)
  if (!normalized) return false

  return ROLE_PERMISSIONS[normalized]?.includes(permission) ?? false
}

export function getRolePermissions(
  role: RoleName | string | null | undefined
): Permission[] {
  const normalized = normalizeRole(role)
  return normalized ? [...ROLE_PERMISSIONS[normalized]] : []
}
