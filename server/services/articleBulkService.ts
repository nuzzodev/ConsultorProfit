// server/services/articleBulkService.ts

import ExcelJS from 'exceljs'
import { articlesRepo } from '../repositories/local/articlesRepo'
import { articulosRepo } from '../repositories/profit/articulosRepo'
import { memoryCache } from '../utils/cache'
import type {
  BulkExcelRow,
  BulkUpsertResult,
  BulkUpdatedItem,
  BulkNotFoundItem,
  BulkDuplicateItem,
  BulkInvalidItem,
  BulkErrorItem,
} from '../../shared/types/articles'

const CACHE_PREFIX = 'article:price:'
const MAX_PRICE = 99999999.99

/** Tamaño de lote para leer artículos existentes (evita listas gigantes en el IN). */
const LOOKUP_CHUNK_SIZE = 1000
/** Tamaño de lote para el UPDATE múltiple (1 sentencia por lote). */
const UPDATE_CHUNK_SIZE = 500

export class ArticleBulkService {

  async bulkUpsertFromExcel(
    rows: BulkExcelRow[],
    userId: number,
  ): Promise<BulkUpsertResult> {
    const updated: BulkUpdatedItem[] = []
    const notFound: BulkNotFoundItem[] = []
    const duplicates: BulkDuplicateItem[] = []
    const invalid: BulkInvalidItem[] = []
    const errors: BulkErrorItem[] = []

    if (!rows.length) {
      return { total: 0, updated, notFound, duplicates, invalid, errors }
    }

    /* 1. Duplicados */
    const seenByCoArt = new Map<string, number>()
    const duplicateCoArts = new Set<string>()

    for (const row of rows) {
      const cleanCoArt = typeof row.co_art === 'string' ? row.co_art.trim() : ''
      if (!cleanCoArt) continue
      if (seenByCoArt.has(cleanCoArt)) {
        duplicateCoArts.add(cleanCoArt)
      } else {
        seenByCoArt.set(cleanCoArt, row.rowNumber)
      }
    }

    for (const row of rows) {
      const cleanCoArt = typeof row.co_art === 'string' ? row.co_art.trim() : ''
      if (!cleanCoArt) continue
      if (duplicateCoArts.has(cleanCoArt)) {
        duplicates.push({
          rowNumber: row.rowNumber,
          co_art: cleanCoArt,
          firstSeenAtRow: seenByCoArt.get(cleanCoArt)!,
        })
      }
    }

    /* 2. Validación */
    const validRows: Array<{
      rowNumber: number
      co_art: string
      price: number | null
      priceTouched: boolean
      majorPrice: number | null
      majorPriceTouched: boolean
      cost: number | null
      costTouched: boolean
    }> = []

    for (const row of rows) {
      const rowNumber = row.rowNumber
      const cleanCoArt = typeof row.co_art === 'string' ? row.co_art.trim() : ''

      if (cleanCoArt && duplicateCoArts.has(cleanCoArt)) continue

      if (!cleanCoArt) {
        invalid.push({
          rowNumber,
          co_art: null,
          reason: 'Código de artículo (co_art) vacío',
        })
        continue
      }

      // Precio detal: OPCIONAL ahora
      const priceCheck = this.parsePriceCell(row.precio_detal)
      if (!priceCheck.ok) {
        invalid.push({
          rowNumber,
          co_art: cleanCoArt,
          reason: `Precio detal inválido: ${priceCheck.reason}`,
        })
        continue
      }

      // Para validar majorPrice, necesitamos el "precio de referencia".
      // Si precio_detal no se toca, usamos Infinity como tope.
      const priceForValidation = priceCheck.touched
        ? priceCheck.value!
        : Number.POSITIVE_INFINITY

      const majorCheck = this.parseMajorPriceCell(row.precio_mayor, priceForValidation)
      if (!majorCheck.ok) {
        invalid.push({
          rowNumber,
          co_art: cleanCoArt,
          reason: `Precio mayor inválido: ${majorCheck.reason}`,
        })
        continue
      }

      const costCheck = this.parseCostCell(row.costo)
      if (!costCheck.ok) {
        invalid.push({
          rowNumber,
          co_art: cleanCoArt,
          reason: `Costo inválido: ${costCheck.reason}`,
        })
        continue
      }

      // Si los 3 están vacíos → no hay nada que actualizar
      if (!priceCheck.touched && !majorCheck.touched && !costCheck.touched) {
        invalid.push({
          rowNumber,
          co_art: cleanCoArt,
          reason: 'La fila no tiene valores para actualizar (todos vacíos)',
        })
        continue
      }

      validRows.push({
        rowNumber,
        co_art: cleanCoArt,
        price: priceCheck.value,
        priceTouched: priceCheck.touched,
        majorPrice: majorCheck.value,
        majorPriceTouched: majorCheck.touched,
        cost: costCheck.value,
        costTouched: costCheck.touched,
      })
    }

    /* 3. Lookup local por lotes (1 consulta por lote, no por fila) */
    type LocalArticleRow = Awaited<
      ReturnType<typeof articlesRepo.getArticlesByAssociationIds>
    >[number]

    const existingMap = new Map<string, LocalArticleRow>()

    for (let i = 0; i < validRows.length; i += LOOKUP_CHUNK_SIZE) {
      const chunk = validRows.slice(i, i + LOOKUP_CHUNK_SIZE)
      const existing = await articlesRepo.getArticlesByAssociationIds(
        chunk.map(r => r.co_art),
      )

      for (const article of existing) {
        existingMap.set(String(article.associationId).trim(), article)
      }
    }

    /* 4. Separar actualizables de inexistentes (solo UPDATE, nunca INSERT) */
    const pendingRows: typeof validRows = []

    for (const row of validRows) {
      if (existingMap.has(row.co_art)) {
        pendingRows.push(row)
      } else {
        notFound.push({ rowNumber: row.rowNumber, co_art: row.co_art })
      }
    }

    /* 5. Actualización por lotes: 1 sentencia por cada UPDATE_CHUNK_SIZE filas */
    for (let i = 0; i < pendingRows.length; i += UPDATE_CHUNK_SIZE) {
      const chunk = pendingRows.slice(i, i + UPDATE_CHUNK_SIZE)

      try {
        const updatedIds = await articlesRepo.bulkUpdatePrices(
          chunk.map(row => ({
            associationId: row.co_art,
            price: row.price,
            priceTouched: row.priceTouched,
            majorPrice: row.majorPrice,
            majorPriceTouched: row.majorPriceTouched,
            cost: row.cost,
            costTouched: row.costTouched,
          })),
          userId,
        )

        for (const row of chunk) {
          // Verificación real: la base confirmó qué filas actualizó.
          if (!updatedIds.has(row.co_art)) {
            errors.push({
              rowNumber: row.rowNumber,
              co_art: row.co_art,
              reason: 'El artículo ya no existe en la base local',
            })
            continue
          }

          memoryCache.delete(`${CACHE_PREFIX}${row.co_art}`)

          const localArticle = existingMap.get(row.co_art)!

          const priceBefore = Number(localArticle.price)
          const majorPriceBefore =
            localArticle.majorPrice != null
              ? Number(localArticle.majorPrice)
              : null
          const costoBefore =
            localArticle.cost != null ? Number(localArticle.cost) : null

          updated.push({
            rowNumber: row.rowNumber,
            co_art: row.co_art,
            price: row.priceTouched ? row.price! : priceBefore,
            priceTouched: row.priceTouched,
            priceBefore,
            majorPrice: row.majorPriceTouched
              ? row.majorPrice
              : majorPriceBefore,
            majorPriceTouched: row.majorPriceTouched,
            majorPriceBefore,
            costo: row.costTouched ? row.cost : costoBefore,
            costoTouched: row.costTouched,
            costoBefore,
          })
        }
      } catch (err: any) {
        // Si falla una sentencia completa, todo el lote queda sin aplicar.
        for (const row of chunk) {
          errors.push({
            rowNumber: row.rowNumber,
            co_art: row.co_art,
            reason: err?.message || 'Error al actualizar el lote',
          })
        }
      }
    }

    return {
      total: rows.length,
      updated,
      notFound,
      duplicates,
      invalid,
      errors,
    }
  }

  /* ==========================================
     PLANTILLA EXCEL
     ========================================== */

  /**
   * Genera la plantilla .xlsx con 3 hojas:
   *   - "Artículos": la que se procesa. Incluye art_des (referencial),
   *     pero precios y costo van vacíos para que el gestor los llene.
   *   - "Consulta": TODOS los artículos con precio local y sus valores
   *     actuales. Solo lectura, no se procesa.
   *   - "Instrucciones": reglas del formato.
   */
  async generateTemplate(): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'Consultor de Precios'
    workbook.created = new Date()

    /* ============ 1. Datos desde DB ============ */
    // Todos los artículos locales (co_art + precios + costo)
    const locales = await articlesRepo.getAllArticlesForConsulta()

    // Batch lookup de art_des en Profit
    let artDesMap = new Map<string, string>()
    if (locales.length > 0) {
      const coArts = locales.map(l => l.associationId.trim())
      artDesMap = await this.fetchDescriptionsFromProfit(coArts)
    }

    /* ============ 2. Hoja "Artículos" ============ */
    const sheet = workbook.addWorksheet('Artículos', {
      views: [{ state: 'frozen', ySplit: 1 }],
    })

    sheet.columns = [
      { header: 'co_art', key: 'co_art', width: 25 },
      { header: 'art_des', key: 'art_des', width: 45 },
      { header: 'precio_detal', key: 'precio_detal', width: 18 },
      { header: 'precio_mayor', key: 'precio_mayor', width: 18 },
      { header: 'costo', key: 'costo', width: 18 },
    ]

    const headerRow = sheet.getRow(1)
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3B6E5C' },
    }
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' }
    headerRow.height = 24

    // Prellenar co_art + art_des; precios y costo van vacíos
    for (const local of locales) {
      const coArt = local.associationId.trim()
      sheet.addRow({
        co_art: coArt,
        art_des: artDesMap.get(coArt) || '',
        precio_detal: null,
        precio_mayor: null,
        costo: null,
      })
    }

    sheet.getColumn('precio_detal').numFmt = '#,##0.00'
    sheet.getColumn('precio_mayor').numFmt = '#,##0.00'
    sheet.getColumn('costo').numFmt = '#,##0.00'

    /* ============ 3. Hoja "Consulta" ============ */
    const consultaSheet = workbook.addWorksheet('Consulta', {
      views: [{ state: 'frozen', ySplit: 1 }],
    })

    consultaSheet.columns = [
      { header: 'co_art', key: 'co_art', width: 25 },
      { header: 'art_des', key: 'art_des', width: 45 },
      { header: 'precio_detal_actual', key: 'precio_detal_actual', width: 20 },
      { header: 'precio_mayor_actual', key: 'precio_mayor_actual', width: 20 },
      { header: 'costo_actual', key: 'costo_actual', width: 18 },
    ]

    const consultaHeader = consultaSheet.getRow(1)
    consultaHeader.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    consultaHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0288D1' }, // azul para diferenciar
    }
    consultaHeader.alignment = { horizontal: 'center', vertical: 'middle' }
    consultaHeader.height = 24

    for (const local of locales) {
      const coArt = local.associationId.trim()
      consultaSheet.addRow({
        co_art: coArt,
        art_des: artDesMap.get(coArt) || '',
        precio_detal_actual: local.price != null ? Number(local.price) : null,
        precio_mayor_actual: local.majorPrice != null ? Number(local.majorPrice) : null,
        costo_actual: local.cost != null ? Number(local.cost) : null,
      })
    }

    consultaSheet.getColumn('precio_detal_actual').numFmt = '#,##0.00'
    consultaSheet.getColumn('precio_mayor_actual').numFmt = '#,##0.00'
    consultaSheet.getColumn('costo_actual').numFmt = '#,##0.00'

    /* ============ 4. Hoja "Instrucciones" ============ */
    const helpSheet = workbook.addWorksheet('Instrucciones')
    helpSheet.columns = [{ header: 'Instrucciones', key: 'text', width: 100 }]

    const helpHeader = helpSheet.getRow(1)
    helpHeader.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 }
    helpHeader.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF3B6E5C' },
    }
    helpHeader.height = 24

    const instructions = [
      '',
      'FORMATO DEL ARCHIVO',
      '====================',
      '',
      'El archivo tiene 3 hojas:',
      '  • Artículos     → hoja que se procesa al subirla',
      '  • Consulta      → solo lectura, para que veas los valores actuales',
      '  • Instrucciones → esta hoja',
      '',
      'COLUMNAS DE LA HOJA "Artículos":',
      '  • co_art         → Código del artículo (obligatorio)',
      '  • art_des        → Descripción (REFERENCIAL, no se procesa)',
      '  • precio_detal   → Precio detal (OPCIONAL, número > 0)',
      '  • precio_mayor   → Precio mayorista (OPCIONAL)',
      '  • costo          → Costo local (OPCIONAL)',
      '',
      'REGLAS',
      '====================',
      '1. Solo se ACTUALIZAN artículos que ya existen en la base local.',
      '   Los que no existan se reportan como "No existen".',
      '',
      '2. Si un co_art aparece más de una vez, NINGUNA de esas filas se procesa.',
      '',
      '3. Si precio_detal, precio_mayor o costo están VACÍOS, NO se modifican.',
      '   Podés llenar solo lo que quieras cambiar.',
      '',
      '4. Si precio_mayor > precio_detal (cuando ambos vienen), la fila se rechaza.',
      '',
      '5. Los precios se redondean a 2 decimales.',
      '',
      '6. La columna art_des es solo para que sepas qué artículo es.',
      '   Podés modificarla, pero el sistema la ignora al procesar.',
      '',
      'SUGERENCIA',
      '====================',
      'Usá la hoja "Consulta" para ver los valores actuales de cada artículo',
      'antes de decidir qué cambiar.',
    ]

    instructions.forEach(text => helpSheet.addRow({ text }))

    /* ============ 5. Exportar ============ */
    const arrayBuffer = await workbook.xlsx.writeBuffer()
    return Buffer.from(arrayBuffer as ArrayBuffer)
  }

  /* ==========================================
     HELPERS
     ========================================== */

  /**
   * Batch lookup de art_des desde Profit.
   * Chunks de 500 para no romper el límite de parámetros de SQL Server.
   */
  /**
 * Batch lookup de art_des desde Profit.
 * Chunks de 500 para no romper el límite de parámetros de SQL Server.
 * Si un co_art no existe en Profit, simplemente no aparece en el Map.
 */
private async fetchDescriptionsFromProfit(coArts: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>()
  if (!coArts.length) return result

  try {
    const batchSize = 500
    for (let i = 0; i < coArts.length; i += batchSize) {
      const chunk = coArts.slice(i, i + batchSize)
      const cleanChunk = chunk.map(id => id.trim()).filter(id => id !== '')
      if (!cleanChunk.length) continue

      const placeholders = cleanChunk.map((_, idx) => `@id${idx}`).join(',')
      const params: Record<string, any> = {}
      cleanChunk.forEach((id, idx) => { params[`id${idx}`] = id })

      const rows = await profitQuery<{ co_art: string; art_des: string }>(
        `SELECT co_art, art_des FROM dbo.saArticulo WHERE co_art IN (${placeholders})`,
        params,
      )

      rows.forEach(r => {
        result.set(r.co_art.trim(), r.art_des?.trim() || '')
      })
    }
  } catch (err: any) {
    console.warn('[ArticleBulkService] No se pudieron traer descripciones de la base de datos de origen:', err?.message)
    // No fallamos la plantilla completa si Profit falla; devolvemos vacío
  }

  return result
}

  private parsePriceCell(raw: string | number | null): {
    ok: true
    value: number | null
    touched: boolean
  } | {
    ok: false
    reason: string
  } {
    if (raw === null || raw === undefined || raw === '') {
      return { ok: true, value: null, touched: false }
    }
    const num = this.normalizeNumber(raw)
    if (num === null) return { ok: false, reason: `"${raw}" no es numérico` }
    if (num <= 0) return { ok: false, reason: 'debe ser mayor a 0' }
    if (num > MAX_PRICE) return { ok: false, reason: `excede el máximo (${MAX_PRICE})` }
    return { ok: true, value: Math.round(num * 100) / 100, touched: true }
  }

  private parseMajorPriceCell(
    raw: string | number | null,
    priceUpperBound: number,
  ): {
    ok: true
    value: number | null
    touched: boolean
  } | {
    ok: false
    reason: string
  } {
    if (raw === null || raw === undefined || raw === '') {
      return { ok: true, value: null, touched: false }
    }
    const num = this.normalizeNumber(raw)
    if (num === null) return { ok: false, reason: `"${raw}" no es numérico` }
    if (num < 0) return { ok: false, reason: 'no puede ser negativo' }
    if (num > MAX_PRICE) return { ok: false, reason: `excede el máximo (${MAX_PRICE})` }
    if (num > priceUpperBound) return { ok: false, reason: 'no puede ser mayor al precio detal' }
    return { ok: true, value: Math.round(num * 100) / 100, touched: true }
  }

  private parseCostCell(raw: string | number | null): {
    ok: true
    value: number | null
    touched: boolean
  } | {
    ok: false
    reason: string
  } {
    if (raw === null || raw === undefined || raw === '') {
      return { ok: true, value: null, touched: false }
    }
    const num = this.normalizeNumber(raw)
    if (num === null) return { ok: false, reason: `"${raw}" no es numérico` }
    if (num < 0) return { ok: false, reason: 'no puede ser negativo' }
    if (num > MAX_PRICE) return { ok: false, reason: `excede el máximo (${MAX_PRICE})` }
    return { ok: true, value: Math.round(num * 100) / 100, touched: true }
  }

  private normalizeNumber(raw: string | number): number | null {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
    if (typeof raw === 'string') {
      const cleaned = raw.replace(/\$/g, '').replace(/\s/g, '').replace(/,/g, '.')
      if (cleaned === '') return null
      const num = Number(cleaned)
      return Number.isFinite(num) ? num : null
    }
    return null
  }
}

export const articleBulkService = new ArticleBulkService()