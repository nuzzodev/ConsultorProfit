// app/composables/users/usersConstants.ts

import type { TableColumn } from "~/components/ui/dynamic-table.vue";
import type { CardField } from "~/components/ui/data-cards.vue";
import { getRoleBadge } from "~/utils/badges";

/* ==========================================
   USERS — Configuración de dominio
   ==========================================
   Define la estructura de presentación de usuarios:
   columnas de tabla y campos de card.

   NO confundir con utils/badges (que es lógica pura).
   Esto es CONFIGURACIÓN de cómo mostrar usuarios.
   ========================================== */

/**
 * Columnas para la vista de tabla de usuarios.
 * Incluye el badge de rol calculado dinámicamente.
 */
export const USER_TABLE_COLUMNS: TableColumn[] = [
  {
    key: "id",
    label: "ID",
    type: "number",
    align: "start",
    sortable: true,
  },
  {
    key: "name",
    label: "Nombre",
    bold: true,
    sortable: true,
  },
  {
    key: "lastName",
    label: "Apellido",
    sortable: true,
  },
  {
    key: "idCard",
    label: "Cédula",
    type: "code",
  },
  {
    key: "roleName",
    label: "Rol",
    type: "status-badge",
    badgeClass: (row) => getRoleBadge(row.roleName),
  },
];

/**
 * Campos para la vista de tarjetas de usuarios.
 * Omite el "name" porque se muestra como título de la card (titleKey).
 */
export const USER_CARD_FIELDS: CardField[] = [
  {
    key: "idCard",
    label: "Cédula",
    type: "code",
    icon: "bi bi-card-heading",
  },
  {
    key: "lastName",
    label: "Apellido",
    icon: "bi bi-person",
  },
  {
    key: "roleName",
    label: "Rol",
    type: "status-badge",
    icon: "bi bi-shield-lock",
    badgeClass: (item) => getRoleBadge(item.roleName),
  },
];