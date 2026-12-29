// app/composables/audits/auditsConstants.ts

import type { TableColumn } from "~/components/ui/dynamic-table.vue";
import type { CardField } from "~/components/ui/data-cards.vue";
import { formatDate } from "~/utils/formatters";

/* ==========================================
   AUDITS — Configuración de dominio
   ==========================================
   Define la estructura de presentación de registros
   de auditoría: columnas, card fields, y mapeos
   de método HTTP / status code a clases de badge.
   ========================================== */

/* ==========================================
   MAPEOS — Badges
   ========================================== */

/**
 * Mapeo de método HTTP → clase de badge.
 * Usa las utilidades de Bootstrap para consistencia
 * con los colores semánticos del sistema.
 */
const METHOD_BADGE_MAP: Record<string, string> = {
  POST: "bg-success text-white font-monospace",
  PUT: "bg-warning text-dark font-monospace",
  PATCH: "bg-warning text-dark font-monospace",
  DELETE: "bg-danger text-white font-monospace",
};

/**
 * Devuelve la clase de badge para un método HTTP.
 * Fallback: `bg-secondary` para métodos desconocidos (GET, OPTIONS, etc.).
 */
export const getMethodBadge = (method: string): string => {
  return METHOD_BADGE_MAP[method] || "bg-secondary text-white";
};

/**
 * Devuelve la clase de badge según el código HTTP.
 * - < 400 → verde (éxito)
 * - ≥ 400 → rojo (error)
 */
export const getStatusCodeBadge = (statusCode: number): string => {
  return statusCode < 400 ? "bg-success text-white" : "bg-danger text-white";
};

/* ==========================================
   COLUMNAS DE TABLA
   ========================================== */

export const AUDIT_TABLE_COLUMNS: TableColumn[] = [
  {
    key: "createdAt",
    label: "Fecha / Hora",
    type: "code",
    sortable: true,
    },
  {
    key: "method",
    label: "Método",
    type: "status-badge",
    badgeClass: (row) => getMethodBadge(row.method),
    sortable: true,
  },
  {
    key: "path",
    label: "Ruta / Endpoint",
    bold: true,
    sortable: true,
  },
  {
    key: "user",
    label: "Usuario",
  },
  {
    key: "origin",
    label: "Origen / IP",
  },
  {
    key: "statusCode",
    label: "Estado",
    type: "status-badge",
    badgeClass: (row) => getStatusCodeBadge(row.statusCode),
  },
];

/* ==========================================
   CARD FIELDS
   ========================================== */

export const AUDIT_CARD_FIELDS: CardField[] = [
  {
    key: "createdAt",
    label: "Fecha",
    type: "code",
    icon: "bi bi-clock-history",
  },
  {
    key: "method",
    label: "Método",
    type: "status-badge",
    icon: "bi bi-lightning",
    badgeClass: (item) => getMethodBadge(item.method),
  },
  {
    key: "user",
    label: "Usuario",
    icon: "bi bi-person",
  },
  {
    key: "origin",
    label: "Origen",
    icon: "bi bi-router",
  },
  {
    key: "statusCode",
    label: "Código HTTP",
    type: "status-badge",
    icon: "bi bi-info-circle",
    badgeClass: (item) => getStatusCodeBadge(item.statusCode),
  },
];