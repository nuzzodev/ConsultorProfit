// app/utils/calculations/prices.ts

/* ==========================================
   CÁLCULOS DE PRECIOS MAYORISTAS
   ==========================================
   Los mayoristas 2 y 3 son DERIVADOS del Mayor 1.
   NO se guardan en DB (decisión de diseño):
   - Si cambia Mayor 1, se recalculan automáticamente.
   - No requiere migraciones.
   - Consistencia garantizada.
   ========================================== */

/** Margen del Mayor 2 respecto al Mayor 1 (+10%) */
export const MAYOR_2_MARGIN = 1.10;

/** Margen del Mayor 3 respecto al Mayor 2 (+15%) */
export const MAYOR_3_MARGIN = 1.15;

/* ==========================================
   HELPERS INTERNOS
   ========================================== */

/**
 * Redondea un número a 2 decimales.
 * Ej: 12.3456 → 12.35
 */
const round2 = (value: number): number => {
  return Math.round(value * 100) / 100;
};

/**
 * Normaliza cualquier input a número válido.
 * Retorna null si es inválido.
 */
const toNumber = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const num = typeof value === "string" ? parseFloat(value) : value;
  return isNaN(num) ? null : num;
};

/* ==========================================
   CÁLCULOS DERIVADOS
   ========================================== */

/**
 * Calcula el Mayor 2 a partir del Mayor 1.
 * Mayor 2 = Mayor 1 × 1.10, redondeado a 2 decimales.
 *
 * @returns Número redondeado, o null si el input es inválido.
 */
export const calcularMayor2 = (
  mayor1: number | string | null | undefined,
): number | null => {
  const m1 = toNumber(mayor1);
  if (m1 === null) return null;
  return round2(m1 * MAYOR_2_MARGIN);
};

/**
 * Calcula el Mayor 3 a partir del Mayor 1 (compuesto).
 * Mayor 3 = Mayor 2 × 1.15 (donde Mayor 2 ya está redondeado).
 *
 * IMPORTANTE: se calcula desde el Mayor 2 YA REDONDEADO,
 * no desde Mayor 1 × 1.265, para evitar drift de redondeo
 * y garantizar que M3 siempre sea "M2 + 15%" exacto en pantalla.
 *
 * @returns Número redondeado, o null si el input es inválido.
 */
export const calcularMayor3 = (
  mayor1: number | string | null | undefined,
): number | null => {
  const m2 = calcularMayor2(mayor1);
  if (m2 === null) return null;
  return round2(m2 * MAYOR_3_MARGIN);
};

/* ==========================================
   API CONVENIENTE
   ========================================== */

export interface PreciosMayoristas {
  mayor1: number | null;
  mayor2: number | null;
  mayor3: number | null;
}

/**
 * Calcula los 3 precios mayoristas de una sola pasada.
 * Útil cuando necesitas los 3 en un mismo componente.
 */
export const calcularPreciosMayoristas = (
  mayor1: number | string | null | undefined,
): PreciosMayoristas => {
  const m1 = toNumber(mayor1);
  return {
    mayor1: m1,
    mayor2: calcularMayor2(m1),
    mayor3: calcularMayor3(m1),
  };
};