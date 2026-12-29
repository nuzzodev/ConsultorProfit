// app/utils/calculations/stock.ts

/* ==========================================
   CÁLCULOS DE STOCK
   ==========================================
   Helpers para consolidar y agrupar información
   de stock por almacén.
   ========================================== */

export interface StockItem {
  des_alma: string;
  stock: number | string;
  [key: string]: any;
}

/**
 * Consolida una lista de stock por almacén, agrupando por nombre
 * de almacén (case-insensitive, sin espacios extremos) y sumando
 * las cantidades duplicadas.
 *
 * Profit a veces devuelve el mismo almacén con distintos registros
 * (ej. por lote o ubicación). Este helper los unifica.
 *
 * @example
 * const consolidado = consolidarStockPorAlmacen([
 *   { des_alma: "PRINCIPAL", stock: 10 },
 *   { des_alma: "principal", stock: 5 },
 *   { des_alma: "TIENDA", stock: 3 },
 * ])
 * // → [
 * //   { des_alma: "PRINCIPAL", stock: 15 },
 * //   { des_alma: "TIENDA", stock: 3 },
 * // ]
 */
export const consolidarStockPorAlmacen = <T extends StockItem>(
  items: T[],
): T[] => {
  const map = new Map<string, T>();

  for (const item of items) {
    const key = item.des_alma.trim().toUpperCase();

    if (map.has(key)) {
      const existing = map.get(key)!;
      existing.stock = Number(existing.stock || 0) + Number(item.stock || 0);
    } else {
      map.set(key, {
        ...item,
        des_alma: item.des_alma.trim(),
        stock: Number(item.stock || 0),
      });
    }
  }

  return Array.from(map.values());
};