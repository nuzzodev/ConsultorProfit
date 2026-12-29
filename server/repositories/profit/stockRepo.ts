import { profitQuery } from '../../utils/profitDb'
import type { StockPorAlmacen } from '../../database/schemaProfit'

export class StockRepo {

  /* ==========================================
     STOCK INDIVIDUAL
     ========================================== */

  /**
   * Obtener stock detallado por almacén para un artículo.
   * - Consolida almacenes con el mismo nombre
   * - Ordena según prioridad personalizada
   */
  async getStockArticulo(coArt: string): Promise<StockPorAlmacen[]> {
    return await profitQuery<StockPorAlmacen>(`
      SELECT 
        al.des_alma,
        SUM(sta.stock) as stock
      FROM dbo.saStockAlmacen sta
      INNER JOIN dbo.saAlmacen al ON sta.co_alma = al.co_alma
      WHERE sta.co_art = @coArt
      GROUP BY al.des_alma
      ORDER BY 
        CASE al.des_alma
          WHEN 'CENTRO' THEN 1
          WHEN 'ESTE' THEN 2
          WHEN 'ZONA' THEN 3
          WHEN 'MERCANCIA EN TRANSITO' THEN 4
          WHEN 'ALMACEN EXHIBICION AG ZONA' THEN 5
          WHEN 'ALMACEN MAYOR EDIFICIO' THEN 6
          WHEN 'TRASLADOS' THEN 7
          ELSE 99
        END,
        al.des_alma
    `, { coArt })
  }

  /* ==========================================
     BATCH LOOKUPS (usados por salesReportService)
     TODO: mover a un `articleBatchRepo` en un futuro refactor.
     ========================================== */

  /**
   * Obtener stock total de una lista de artículos EXCLUYENDO el almacén 90.
   * Devuelve un Map<coArt, stock>.
   */
  async getStockByArticles(coArts: string[]): Promise<Map<string, number>> {
    if (!coArts?.length) return new Map()

    const batchSize = 500
    const result = new Map<string, number>()

    for (let i = 0; i < coArts.length; i += batchSize) {
      const chunk = coArts.slice(i, i + batchSize)

      const idsParam = chunk.map((_, idx) => `@id${idx}`).join(',')
      const params: Record<string, any> = {}
      chunk.forEach((id, idx) => {
        params[`id${idx}`] = id.trim()
      })

      const query = `
        SELECT 
          co_art,
          SUM(stock) as almacenamiento
        FROM dbo.saStockAlmacen
        WHERE co_art IN (${idsParam})
          AND co_alma != '90'
        GROUP BY co_art
      `

      const rows = await profitQuery<{ co_art: string; almacenamiento: number }>(query, params)

      rows.forEach(row => {
        result.set(row.co_art.trim(), Number(row.almacenamiento) || 0)
      })
    }

    return result
  }

  /**
   * Obtener stock en tránsito (almacén 90) de una lista de artículos.
   * Devuelve un Map<coArt, stock>.
   */
  async getTransitStockByArticles(coArts: string[]): Promise<Map<string, number>> {
    if (!coArts?.length) return new Map()

    const batchSize = 500
    const result = new Map<string, number>()

    for (let i = 0; i < coArts.length; i += batchSize) {
      const chunk = coArts.slice(i, i + batchSize)

      const idsParam = chunk.map((_, idx) => `@id${idx}`).join(',')
      const params: Record<string, any> = {}
      chunk.forEach((id, idx) => {
        params[`id${idx}`] = id.trim()
      })

      const query = `
        SELECT 
          co_art,
          SUM(stock) as almacenamiento
        FROM dbo.saStockAlmacen
        WHERE co_art IN (${idsParam})
          AND co_alma = '90'
        GROUP BY co_art
      `

      const rows = await profitQuery<{ co_art: string; almacenamiento: number }>(query, params)

      rows.forEach(row => {
        result.set(row.co_art.trim(), Number(row.almacenamiento) || 0)
      })
    }

    return result
  }

  /**
   * Obtener descripción (art_des) de una lista de artículos.
   * Devuelve un Map<coArt, art_des>.
   */
  async getArticleDescriptions(coArts: string[]): Promise<Map<string, string>> {
    if (!coArts?.length) return new Map()

    const batchSize = 500
    const result = new Map<string, string>()

    for (let i = 0; i < coArts.length; i += batchSize) {
      const chunk = coArts.slice(i, i + batchSize)

      const idsParam = chunk.map((_, idx) => `@id${idx}`).join(',')
      const params: Record<string, any> = {}
      chunk.forEach((id, idx) => {
        params[`id${idx}`] = id.trim()
      })

      const query = `
        SELECT 
          co_art,
          art_des
        FROM dbo.saArticulo
        WHERE co_art IN (${idsParam})
      `

      const rows = await profitQuery<{ co_art: string; art_des: string }>(query, params)

      rows.forEach(row => {
        result.set(row.co_art.trim(), row.art_des?.trim() || '')
      })
    }

    return result
  }
}

export const stockRepo = new StockRepo()