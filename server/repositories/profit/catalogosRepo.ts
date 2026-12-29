import { profitQuery } from '../../utils/profitDb'
import type { LineaArticulo, Almacen, Color, CategoriaArticulo, SubLinea } from '../../database/schemaProfit'

export class CatalogosRepo {
  
  /**
   * Obtener todas las líneas de artículos
   */
  async getLineas(): Promise<LineaArticulo[]> {
    return await profitQuery<LineaArticulo>(`
      SELECT 
        co_lin as codigo,
        lin_des as descripcion
      FROM dbo.saLineaArticulo 
      WHERE co_lin IN (SELECT DISTINCT co_lin FROM dbo.saArticulo)
      ORDER BY lin_des
    `)
  }

  /**
   * Obtener todos los almacenes con stock
   */
  async getAlmacenes(): Promise<Almacen[]> {
    return await profitQuery<Almacen>(`
      SELECT 
        co_alma as codigo,
        des_alma as descripcion
      FROM dbo.saAlmacen 
      WHERE co_alma IN (SELECT DISTINCT co_alma FROM dbo.saStockAlmacen WHERE stock != 0)
      ORDER BY des_alma
    `)
  }

  /**
   * Obtener todos los colores disponibles
   */
  async getColores(): Promise<Color[]> {
    return await profitQuery<Color>(`
      SELECT 
        co_color as codigo,
        des_color as descripcion
      FROM dbo.saColor 
      WHERE co_color IN (SELECT DISTINCT co_color FROM dbo.saArticulo)
      ORDER BY des_color
    `)
  }

  /**
   * Obtener todas las categorías de artículos
   */
  async getCategorias(): Promise<CategoriaArticulo[]> {
    return await profitQuery<CategoriaArticulo>(`
      SELECT 
        co_cat as codigo,
        cat_des as descripcion
      FROM dbo.saCatArticulo 
      WHERE co_cat IN (SELECT DISTINCT co_cat FROM dbo.saArticulo)
      ORDER BY cat_des
    `)
  }

  /**
   * Obtener sub-líneas (opcionalmente filtradas por línea)
   */
  async getSubLineas(linea?: string): Promise<SubLinea[]> {
    const conditions: string[] = []
    const params: Record<string, any> = {}

    conditions.push(`co_subl IN (SELECT DISTINCT co_subl FROM dbo.saArticulo)`)
    
    if (linea) {
      conditions.push(`co_lin = @linea`)
      params.linea = linea
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`

    return await profitQuery<SubLinea>(`
      SELECT 
        co_subl as codigo,
        subl_des as descripcion,
        co_lin as linea_codigo
      FROM dbo.saSubLinea 
      ${whereClause}
      ORDER BY subl_des
    `, params)
  }
}

export const catalogosRepo = new CatalogosRepo()