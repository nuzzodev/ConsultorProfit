import { localDb } from '../../utils/localDb'
import { articles, users } from '../../database/schemaLocal'
import { eq, inArray, sql, desc } from 'drizzle-orm'
import type { CreateLocalArticle, UpdateLocalArticle } from '../../../shared/types/articles'

/** Fila de entrada para la actualización masiva de precios. */
export interface BulkPriceUpdateInput {
  associationId: string
  price: number | null
  priceTouched: boolean
  majorPrice: number | null
  majorPriceTouched: boolean
  cost: number | null
  costTouched: boolean
}

export class ArticlesRepo {

  async createArticle(data: CreateLocalArticle) {
    try {
      const [article] = await localDb.insert(articles)
        .values({
          associationId: data.associationId,
          price: data.price.toString(),
          majorPrice: data.majorPrice != null ? data.majorPrice.toString() : null,
          cost: data.cost != null ? data.cost.toString() : null,
          imgUrl: data.imgUrl ?? null,
          lastModBy: data.lastModBy || null,
          lastModAt: new Date()
        })
        .returning()
      return article
    } catch (error: any) {
      if (error.code === '23505') {
        throw new Error(`Ya existe un precio para el artículo ${data.associationId}`)
      }
      throw error
    }
  }

  async updateArticleByAssociationId(associationId: string, data: UpdateLocalArticle) {
    const [updated] = await localDb.update(articles)
      .set({
        ...(data.price !== undefined && { price: data.price.toString() }),
        ...(data.majorPrice !== undefined && {
          majorPrice: data.majorPrice != null ? data.majorPrice.toString() : null
        }),
        ...(data.cost !== undefined && {
          cost: data.cost != null ? data.cost.toString() : null
        }),
        ...(data.imgUrl !== undefined && { imgUrl: data.imgUrl }),
        ...(data.lastModBy !== undefined && { lastModBy: data.lastModBy }),
        updatedAt: new Date(),
        lastModAt: new Date()
      })
      .where(eq(articles.associationId, associationId))
      .returning()

    if (!updated) {
      throw new Error(`Artículo con association_id ${associationId} no encontrado`)
    }
    return updated
  }

  /**
   * Actualiza precios de varios artículos en UNA sola sentencia SQL.
   *
   * Se usa `UPDATE ... FROM (VALUES ...)` para que el coste no dependa de la
   * cantidad de filas: un lote de N artículos genera 1 round-trip a la base,
   * no N. Las columnas que la fila no toca conservan su valor actual.
   *
   * Devuelve los `association_id` que la base efectivamente actualizó, para
   * poder reportar con certeza qué se aplicó y qué no.
   */
  async bulkUpdatePrices(
    updates: BulkPriceUpdateInput[],
    lastModBy: number
  ): Promise<Set<string>> {
    if (!updates.length) return new Set()

    const now = new Date()

    const values = updates.map(u => sql`(
      ${u.associationId}::varchar,
      ${u.price}::numeric,
      ${u.priceTouched}::boolean,
      ${u.majorPrice}::numeric,
      ${u.majorPriceTouched}::boolean,
      ${u.cost}::numeric,
      ${u.costTouched}::boolean
    )`)

    const result = await localDb.execute(sql`
      UPDATE ${articles} AS a
      SET
        price = CASE WHEN v.set_price THEN v.price ELSE a.price END,
        major_price = CASE WHEN v.set_major_price THEN v.major_price ELSE a.major_price END,
        cost = CASE WHEN v.set_cost THEN v.cost ELSE a.cost END,
        last_mod_by = ${lastModBy},
        last_mod_at = ${now},
        updated_at = ${now}
      FROM (VALUES ${sql.join(values, sql`, `)})
        AS v(association_id, price, set_price, major_price, set_major_price, cost, set_cost)
      WHERE a.association_id = v.association_id
      RETURNING a.association_id
    `)

    const rows = (
      result as unknown as { rows: Array<{ association_id: string }> }
    ).rows ?? []
    return new Set(
      rows.map((row: any) => String(row.association_id ?? '').trim())
    )
  }

  async getArticleByAssociationId(associationId: string) {
    const result = await localDb.select({
      id: articles.id,
      associationId: articles.associationId,
      price: articles.price,
      majorPrice: articles.majorPrice,
      cost: articles.cost,
      imgUrl: articles.imgUrl,
      lastModBy: articles.lastModBy,
      lastModAt: articles.lastModAt,
      updatedAt: articles.updatedAt,
      userName: users.name,
      userLastName: users.lastName
    })
      .from(articles)
      .leftJoin(users, eq(articles.lastModBy, users.id))
      .where(eq(articles.associationId, associationId))
      .limit(1)

    return result[0] || null
  }

  async getArticlesByAssociationIds(associationIds: string[]) {
    if (!associationIds?.length) return []

    const cleanIds = associationIds
      .filter(id => id != null)
      .map(id => String(id).trim())
      .filter(id => id !== '')

    if (!cleanIds.length) return []

    return await localDb.select({
      id: articles.id,
      associationId: articles.associationId,
      price: articles.price,
      majorPrice: articles.majorPrice,
      cost: articles.cost,
      imgUrl: articles.imgUrl,
      lastModBy: articles.lastModBy,
      lastModAt: articles.lastModAt,
      userName: users.name,
      userLastName: users.lastName
    })
      .from(articles)
      .leftJoin(users, eq(articles.lastModBy, users.id))
      .where(inArray(articles.associationId, cleanIds))
  }

    /* ==========================================
     CONSULTA PARA TEMPLATE EXCEL
     ========================================== */

  /**
   * Devuelve TODOS los artículos locales con sus precios y costo actuales.
   * Usado para la hoja "Consulta" de la plantilla Excel.
   * Ordenado por associationId para que sea predecible.
   */
  async getAllArticlesForConsulta() {
    return await localDb.select({
      associationId: articles.associationId,
      price: articles.price,
      majorPrice: articles.majorPrice,
      cost: articles.cost,
    })
      .from(articles)
      .orderBy(articles.associationId)
  }

  /* ==========================================
     VERIFICACIÓN DE CONSISTENCIA
     ========================================== */

  async getAllAssociationIds(): Promise<string[]> {
    const result = await localDb
      .select({ associationId: articles.associationId })
      .from(articles)
      .orderBy(articles.associationId)

    return result.map(r => r.associationId.trim())
  }

  async markAsOrphans(associationIds: string[]) {
    if (!associationIds.length) return 0

    const cleanIds = associationIds.map(id => id.trim())

    const result = await localDb
      .update(articles)
      .set({
        isOrphan: true,
        orphanDetectedAt: new Date(),
        lastVerifiedAt: new Date(),
        updatedAt: new Date()
      })
      .where(inArray(articles.associationId, cleanIds))

    return result.rowCount || 0
  }

  async markAsVerified(associationIds: string[]) {
    if (!associationIds.length) return 0

    const cleanIds = associationIds.map(id => id.trim())

    const result = await localDb
      .update(articles)
      .set({
        isOrphan: false,
        orphanDetectedAt: null,
        lastVerifiedAt: new Date()
      })
      .where(inArray(articles.associationId, cleanIds))

    return result.rowCount || 0
  }

  async getOrphans(pagina: number = 1, porPagina: number = 20) {
    const page = Math.max(1, pagina)
    const limit = Math.min(100, Math.max(1, porPagina))
    const offset = (page - 1) * limit

    return await localDb
      .select({
        id: articles.id,
        associationId: articles.associationId,
        price: articles.price,
        lastModAt: articles.lastModAt,
        orphanDetectedAt: articles.orphanDetectedAt,
        userName: users.name,
        userLastName: users.lastName
      })
      .from(articles)
      .leftJoin(users, eq(articles.lastModBy, users.id))
      .where(eq(articles.isOrphan, true))
      .orderBy(articles.orphanDetectedAt)
      .limit(limit)
      .offset(offset)
  }

  async countOrphans(): Promise<number> {
    const result = await localDb
      .select({ total: sql<number>`COUNT(*)` })
      .from(articles)
      .where(eq(articles.isOrphan, true))

    return result[0]?.total || 0
  }

  async getConsistencyStatus() {
    const total = await localDb
      .select({ total: sql<number>`COUNT(*)` })
      .from(articles)

    const orphans = await localDb
      .select({ total: sql<number>`COUNT(*)` })
      .from(articles)
      .where(eq(articles.isOrphan, true))

    const lastVerified = await localDb
      .select({ lastVerifiedAt: articles.lastVerifiedAt })
      .from(articles)
      .where(sql`${articles.lastVerifiedAt} IS NOT NULL`)
      .orderBy(desc(articles.lastVerifiedAt))
      .limit(1)

    return {
      totalArticles: total[0]?.total || 0,
      orphans: orphans[0]?.total || 0,
      lastVerification: lastVerified[0]?.lastVerifiedAt || null
    }
  }

  async getAllOrphans() {
    return await localDb
      .select({
        id: articles.id,
        associationId: articles.associationId,
        price: articles.price,
        lastModAt: articles.lastModAt,
        orphanDetectedAt: articles.orphanDetectedAt,
        userName: users.name,
        userLastName: users.lastName
      })
      .from(articles)
      .leftJoin(users, eq(articles.lastModBy, users.id))
      .where(eq(articles.isOrphan, true))
      .orderBy(articles.orphanDetectedAt)
  }
}

export const articlesRepo = new ArticlesRepo()