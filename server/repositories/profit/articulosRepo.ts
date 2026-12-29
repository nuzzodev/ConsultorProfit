// server/repositories/profit/articulosRepo.ts

import { profitQuery } from "../../utils/profitDb";
import type { ArticuloConStock, ArticuloFiltros } from "../../database/schemaProfit";

/* ==========================================
   CONSTANTES
   ========================================== */
const ALMACEN_TRANSITO = "90";

/**
 * JOINs base compartidos por todas las queries de artículos.
 * Los catálogos (color, categoría, sublínea, línea) son INNER porque
 * todo artículo en Profit tiene esos campos poblados.
 */
const BASE_JOINS = `
  INNER JOIN dbo.saColor c ON a.co_color = c.co_color
  INNER JOIN dbo.saCatArticulo ca ON a.co_cat = ca.co_cat
  INNER JOIN (SELECT DISTINCT co_subl, subl_des FROM dbo.saSubLinea) sbl ON a.co_subl = sbl.co_subl
  INNER JOIN dbo.saLineaArticulo l ON a.co_lin = l.co_lin
`;

/**
 * Columnas base de un artículo (sin stock).
 */
const BASE_COLUMNS = `
  a.co_art, a.art_des,
  c.des_color, ca.cat_des, sbl.subl_des, l.lin_des
`;

export class ArticulosRepo {

  /* ==========================================
     BUILDERS COMPARTIDOS
     ========================================== */

  private buildWhereClause(
    filtros: ArticuloFiltros,
    stockAlias: string = "stock_total",
  ): { whereClause: string; params: Record<string, any> } {
    const {
      busqueda = "",
      linea = "",
      sublinea = "",
      color = "",
      categoria = "",
      soloConStock = true,
    } = filtros;

    const conditions: string[] = [];
    const params: Record<string, any> = {};

    if (busqueda) {
      conditions.push(`(a.art_des LIKE @busqueda OR a.co_art LIKE @busqueda)`);
      params.busqueda = `%${busqueda}%`;
    }
    if (linea) {
      conditions.push(`a.co_lin = @linea`);
      params.linea = linea;
    }
    if (sublinea) {
      conditions.push(`a.co_subl = @sublinea`);
      params.sublinea = sublinea;
    }
    if (color) {
      conditions.push(`a.co_color = @color`);
      params.color = color;
    }
    if (categoria) {
      conditions.push(`a.co_cat = @categoria`);
      params.categoria = categoria;
    }
    if (soloConStock) {
      conditions.push(`COALESCE(${stockAlias}.almacenamiento, 0) > 0`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    return { whereClause, params };
  }

  private buildWhereClauseReporte(filtros: ArticuloFiltros): { whereClause: string; params: Record<string, any> } {
    const {
      busqueda = "",
      linea = "",
      sublinea = "",
      color = "",
      categoria = "",
      almacen = "",
      soloConStock = true,
    } = filtros;

    const conditions: string[] = [];
    const params: Record<string, any> = {};

    if (busqueda) {
      conditions.push(`(a.art_des LIKE @busqueda OR a.co_art LIKE @busqueda)`);
      params.busqueda = `%${busqueda}%`;
    }
    if (linea) { conditions.push(`a.co_lin = @linea`); params.linea = linea; }
    if (sublinea) { conditions.push(`a.co_subl = @sublinea`); params.sublinea = sublinea; }
    if (color) { conditions.push(`a.co_color = @color`); params.color = color; }
    if (categoria) { conditions.push(`a.co_cat = @categoria`); params.categoria = categoria; }

    if (almacen && almacen !== ALMACEN_TRANSITO) {
      conditions.push(`COALESCE(stock_actual.total, 0) > 0`);
    }

    if (soloConStock) {
      conditions.push(`(COALESCE(stock_actual.total, 0) > 0 OR COALESCE(stock_transito.total, 0) > 0)`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    return { whereClause, params };
  }

  private buildStockSubquery(
    almacen?: string,
    soloConStock: boolean = true,
  ): { subquery: string; params: Record<string, any> } {
    const params: Record<string, any> = {};

    let subquery = `
      SELECT co_art, SUM(stock) as almacenamiento
      FROM dbo.saStockAlmacen
      WHERE 1 = 1
    `;

    if (soloConStock) {
      subquery += ` AND stock != 0`;
    }

    if (almacen) {
      subquery += ` AND co_alma = @almacen`;
      params.almacen = almacen;
    }

    subquery += ` GROUP BY co_art`;
    return { subquery, params };
  }

  private buildStockActualSubquery(
    almacen?: string,
    soloConStock: boolean = true,
  ): { subquery: string; params: Record<string, any> } {
    const params: Record<string, any> = {};

    let subquery = `
      SELECT co_art, SUM(stock) as total
      FROM dbo.saStockAlmacen
      WHERE co_alma != '${ALMACEN_TRANSITO}'
    `;

    if (soloConStock) subquery += ` AND stock != 0`;

    if (almacen && almacen !== ALMACEN_TRANSITO) {
      subquery += ` AND co_alma = @almacenActual`;
      params.almacenActual = almacen;
    }

    subquery += ` GROUP BY co_art`;
    return { subquery, params };
  }

  private buildStockTransitoSubquery(
    soloConStock: boolean = true,
  ): { subquery: string; params: Record<string, any> } {
    let subquery = `
      SELECT co_art, SUM(stock) as total
      FROM dbo.saStockAlmacen
      WHERE co_alma = '${ALMACEN_TRANSITO}'
    `;
    if (soloConStock) subquery += ` AND stock != 0`;
    subquery += ` GROUP BY co_art`;
    return { subquery, params: {} };
  }

  private buildOrderClause(
    ordenarPor: string,
    direccionOrden: string,
    incluirCoArt: boolean = false,
  ): string {
    const columnasPermitidas = [
      ...(incluirCoArt ? ["co_art"] : []),
      "art_des",
      "des_color",
      "cat_des",
      "subl_des",
      "lin_des",
      "almacenamiento",
    ];
    const ordenValido = columnasPermitidas.includes(ordenarPor) ? ordenarPor : "art_des";
    const direccionValida = direccionOrden.toUpperCase() === "DESC" ? "DESC" : "ASC";
    return `ORDER BY ${ordenValido} ${direccionValida}`;
  }

  /* ==========================================
     MÉTODOS DEL FRONTEND
     ========================================== */

  /** Búsqueda paginada (sin costo — ahora se lee de local) */
  async buscarArticulos(filtros: ArticuloFiltros): Promise<ArticuloConStock[]> {
    const { pagina = 1, porPagina = 20, ordenarPor = "art_des", direccionOrden = "ASC" } = filtros;
    const page = Math.max(1, Number(pagina));
    const limit = Math.min(100, Math.max(1, Number(porPagina)));
    const offset = (page - 1) * limit;

    const { whereClause, params: whereParams } = this.buildWhereClause(filtros);
    const { subquery: stockSubquery, params: stockParams } = this.buildStockSubquery(
      filtros.almacen,
      filtros.soloConStock,
    );
    const orderClause = this.buildOrderClause(ordenarPor, direccionOrden);

    const query = `
      SELECT 
        ${BASE_COLUMNS},
        COALESCE(stock_total.almacenamiento, 0) as almacenamiento
      FROM dbo.saArticulo a 
      ${BASE_JOINS}
      LEFT JOIN (${stockSubquery}) stock_total ON stock_total.co_art = a.co_art
      ${whereClause}
      ${orderClause}
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `;

    return await profitQuery<ArticuloConStock>(query, {
      ...whereParams,
      ...stockParams,
      offset,
      limit,
    });
  }

  /** Conteo total para paginación */
  async contarArticulos(filtros: ArticuloFiltros): Promise<number> {
    const { whereClause, params: whereParams } = this.buildWhereClause(filtros);
    const { subquery: stockSubquery, params: stockParams } = this.buildStockSubquery(
      filtros.almacen,
      filtros.soloConStock,
    );

    const countQuery = `
      SELECT COUNT(*) as total FROM (
        SELECT a.co_art
        FROM dbo.saArticulo a 
        ${BASE_JOINS}
        LEFT JOIN (${stockSubquery}) stock_total ON stock_total.co_art = a.co_art
        ${whereClause}
      ) as resultados
    `;

    const result = await profitQuery<{ total: number }>(countQuery, {
      ...whereParams,
      ...stockParams,
    });
    return result[0]?.total || 0;
  }

  /**
   * Artículo individual.
   * Usa LEFT JOIN de stock (devuelve artículos sin stock con almacenamiento = 0).
   * Sin costo: se enriquece desde local.
   */
  async getArticulo(coArt: string): Promise<ArticuloConStock | null> {
    const { subquery: stockSubquery, params: stockParams } = this.buildStockSubquery(undefined, false);

    const resultados = await profitQuery<ArticuloConStock>(`
      SELECT 
        ${BASE_COLUMNS},
        COALESCE(stock_total.almacenamiento, 0) as almacenamiento
      FROM dbo.saArticulo a 
      ${BASE_JOINS}
      LEFT JOIN (${stockSubquery}) stock_total ON stock_total.co_art = a.co_art
      WHERE a.co_art = @coArt
    `, { coArt, ...stockParams });

    return resultados[0] || null;
  }

  /**
   * Verifica cuáles IDs existen en Profit (batch, usado por consistencyService).
   */
  async verifyArticlesExist(ids: string[], batchSize: number = 500): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const existingIds = new Set<string>();

    for (let i = 0; i < ids.length; i += batchSize) {
      const chunk = ids.slice(i, i + batchSize);
      const cleanChunk = chunk.map((id) => id.trim());
      const idsParam = cleanChunk.map((_, idx) => `@id${idx}`).join(",");
      const params: Record<string, any> = {};
      cleanChunk.forEach((id, idx) => { params[`id${idx}`] = id; });

      const query = `SELECT co_art FROM dbo.saArticulo WHERE co_art IN (${idsParam})`;
      const results = await profitQuery<{ co_art: string }>(query, params);
      results.forEach((r) => existingIds.add(r.co_art.trim()));
    }
    return existingIds;
  }

  /* ==========================================
     MÉTODOS DEL REPORTE (con actual + por llegar)
     ========================================== */

  async obtenerTodosArticulosParaReporte(
    filtros: Omit<ArticuloFiltros, "pagina" | "porPagina">,
  ): Promise<ArticuloConStock[]> {
    const { ordenarPor = "art_des", direccionOrden = "ASC" } = filtros;

    const { whereClause, params: whereParams } = this.buildWhereClauseReporte(filtros);
    const { subquery: stockActual, params: stockActualParams } = this.buildStockActualSubquery(
      filtros.almacen,
      filtros.soloConStock,
    );
    const { subquery: stockTransito, params: stockTransitoParams } = this.buildStockTransitoSubquery(
      filtros.soloConStock,
    );
    const orderClause = this.buildOrderClause(ordenarPor, direccionOrden, true);

    const query = `
      SELECT 
        ${BASE_COLUMNS},
        COALESCE(stock_actual.total, 0) as almacenamiento,
        COALESCE(stock_transito.total, 0) as porLlegar
      FROM dbo.saArticulo a 
      ${BASE_JOINS}
      LEFT JOIN (${stockActual}) stock_actual ON stock_actual.co_art = a.co_art
      LEFT JOIN (${stockTransito}) stock_transito ON stock_transito.co_art = a.co_art
      ${whereClause}
      ${orderClause}
    `;

    return await profitQuery<ArticuloConStock>(query, {
      ...whereParams,
      ...stockActualParams,
      ...stockTransitoParams,
    });
  }
}

export const articulosRepo = new ArticulosRepo();