// app/composables/articulos/articulosConstants.ts

import type { TableColumn } from "~/components/ui/dynamic-table.vue";
import type { CardField } from "~/components/ui/data-cards.vue";

/* ==========================================
   ARTICULOS — Configuración de dominio
   ==========================================
   Define la estructura de presentación de artículos:
   columnas de tabla y campos de card.

   IMPORTANTE: Algunas columnas/campos dependen de
   permisos del usuario. Por eso son FUNCIONES que
   reciben los permisos como parámetros.

   Permisos relevantes:
   - products:price       → Ver precio DETAL
   - products:major:view  → Ver precio MAYOR 1/2/3
   - products:cost:view   → Ver costo
   ========================================== */

interface ArticuloConfigOptions {
  /** Puede ver precios DETAL (products:price) */
  canViewDetailPrice: boolean;
  /** Puede ver precios MAYOR 1 (products:major:view) */
  canViewMajorPrice: boolean;
  /** Puede ver costos (products:cost:view) */
  canViewCost: boolean;
}

/* ==========================================
   COLUMNAS DE TABLA
   ========================================== */

/**
 * Construye las columnas de la tabla de artículos
 * según los permisos del usuario.
 *
 * Orden: datos base → detal (si aplica) →
 *        mayor 1 (si aplica) → costo (si aplica) →
 *        stock total.
 */
export const buildArticuloColumns = ({
  canViewDetailPrice,
  canViewMajorPrice,
  canViewCost,
}: ArticuloConfigOptions): TableColumn[] => {
  const columns: TableColumn[] = [
    {
      key: "co_art",
      label: "Código",
      type: "code",
      sortable: true,
      width: "12.5%",
    },
    {
      key: "art_des",
      label: "Descripción",
      bold: true,
      sortable: true,
      width: "18%",
    },
    { key: "des_color", label: "Uso", sortable: true, width: "10%" },
    { key: "lin_des", label: "Línea", sortable: true, width: "10%" },
    { key: "subl_des", label: "Sublínea", sortable: true, width: "11%" },
  ];


  if (canViewCost) {
    columns.push({
      key: "costo",
      label: "Costo",
      align: "center",
      width: "9%",
    });
  }

  if (canViewMajorPrice) {
    columns.push({
      key: "majorPrice",
      label: "Mayor 1",
      align: "center",
      width: "9%",
    });
  }

  if (canViewDetailPrice) {
    columns.push({
      key: "price",
      label: "Detal",
      align: "center",
      width: "9%",
    });
  }

  columns.push({
    key: "almacenamiento",
    label: "Stock Total",
    type: "status-badge",
    align: "end",
    sortable: true,
    width: "6.5%",
    badgeClass: (row) =>
      row.almacenamiento > 0 ? "badge-success" : "badge-danger",
  });

  return columns;
};

/* ==========================================
   CARD FIELDS
   ========================================== */

/**
 * Construye los campos de las cards de artículos
 * según los permisos del usuario.
 *
 * Nota: el campo `art_des` no se incluye porque
 * se muestra como título de la card (titleKey).
 */
export const buildArticuloCardFields = ({
  canViewDetailPrice,
  canViewMajorPrice,
  canViewCost,
}: ArticuloConfigOptions): CardField[] => {
  const fields: CardField[] = [
    { key: "co_art", label: "Código", type: "code", icon: "bi bi-upc-scan" },
    { key: "des_color", label: "Uso", icon: "bi bi-upc-scan" },
    { key: "lin_des", label: "Línea", icon: "bi bi-tag" },
  ];

  if (canViewCost) {
    fields.push({
      key: "costo",
      label: "Costo",
      icon: "bi bi-tags",
    });
  }

  if (canViewMajorPrice) {
    fields.push({
      key: "majorPrice",
      label: "Mayor 1",
      icon: "bi bi-cash-stack",
    });
  }

  if (canViewDetailPrice) {
    fields.push({
      key: "price",
      label: "Detal",
      icon: "bi bi-currency-dollar",
    });
  }

  

  fields.push({
    key: "almacenamiento",
    label: "Stock",
    type: "status-badge",
    icon: "bi bi-box-seam",
    badgeClass: (item) =>
      item.almacenamiento > 0 ? "badge-success" : "badge-danger",
  });

  return fields;
};