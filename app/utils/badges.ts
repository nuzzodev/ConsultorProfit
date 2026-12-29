// app/utils/badges.ts

import { ROLES, normalizeRole, type RoleName } from "~~/shared/types/role";

/* ==========================================
   HELPERS DE BADGES
   ========================================== */

/**
 * Mapeo de rol → clase de badge.
 * Tipado por RoleName: si se agrega un rol, TypeScript obliga a mapearlo.
 */
const ROLE_BADGE_MAP: Record<RoleName, string> = {
  [ROLES.ADMIN]: "badge-admin",
  [ROLES.VENDEDOR]: "badge-vendedor",
  [ROLES.CONSULTOR]: "badge-consultor",
  [ROLES.GESTOR]: "badge-gestor",
  [ROLES.AUDITOR]: "badge-auditor",
  [ROLES.CAJERO]: "badge-cajero",
};

/**
 * Devuelve la clase de badge correspondiente a un rol.
 */
export const getRoleBadge = (role?: string | null): string => {
  const normalized = normalizeRole(role);
  return normalized ? ROLE_BADGE_MAP[normalized] : "badge-default";
};

/**
 * Devuelve la clase de badge según el estado activo/inactivo.
 */
export const getActiveBadge = (isActive: boolean): string => {
  return isActive ? "badge-activo" : "badge-inactivo";
};
