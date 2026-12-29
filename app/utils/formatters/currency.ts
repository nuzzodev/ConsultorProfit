// app/utils/formatters/currency.ts

/* ==========================================
   FORMATEADORES DE MONEDA
   ==========================================
   Todas las monedas usan formato es-VE:
   - Separador de miles: punto (.)
   - Separador decimal: coma (,)
   - 2 decimales fijos

   Ejemplos:
   - Bs. 1234.5  → "1.234,50"
   - USD 1234.5  → "$1.234,50"
   ========================================== */

const LOCALE = "es-VE";

/* ==========================================
   HELPERS INTERNOS
   ========================================== */

/**
 * Normaliza cualquier input a número válido.
 * Retorna null si es inválido (no lanza).
 */
const toNumber = (value: number | string | null | undefined): number | null => {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return isNaN(num) ? null : num;
};

/**
 * Formatea un número con separador de miles y 2 decimales.
 * Base para todas las monedas.
 */
const formatWithDecimals = (value: number, decimals: number = 2): string => {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
};

/* ==========================================
   BOLÍVARES
   ========================================== */

/**
 * Formatea un número al formato de moneda local de Venezuela.
 * Sin símbolo, solo el número formateado.
 * Ej: 1234.5 → "1.234,50"
 */
export const formatBs = (
  amount: number | string | null | undefined,
): string => {
  const num = toNumber(amount);
  if (num === null) return "0,00";
  return formatWithDecimals(num, 2);
};

/**
 * Formatea un número con el símbolo "Bs." adelante.
 * Ej: 1234.5 → "Bs. 1.234,50"
 */
export const formatBsWithSymbol = (
  amount: number | string | null | undefined,
): string => {
  const num = toNumber(amount);
  if (num === null) return "Bs. 0,00";
  return `Bs. ${formatWithDecimals(num, 2)}`;
};

/* ==========================================
   DÓLARES
   ========================================== */

/**
 * Formatea un número en formato USD con separador es-VE.
 * Ej: 1234.5 → "$1.234,50"
 */
export const formatUSD = (
  amount: number | string | null | undefined,
): string => {
  const num = toNumber(amount);
  if (num === null) return "$0,00";
  return `$${formatWithDecimals(num, 2)}`;
};

/* ==========================================
   CONVERSIONES
   ========================================== */

/**
 * Calcula el equivalente en bolívares dado un precio en dólares
 * y una tasa de cambio.
 * Retorna el monto formateado en bolívares o "N/D" si los datos
 * no son válidos.
 */
export const calcularBolivares = (
  precioDolares: number | string | null | undefined,
  tasaDolar: number | string | null | undefined,
): string => {
  const numPrecio = toNumber(precioDolares);
  const numTasa = toNumber(tasaDolar);

  if (numPrecio === null || numTasa === null || numTasa <= 0) {
    return "N/D";
  }

  return formatBs(numPrecio * numTasa);
};