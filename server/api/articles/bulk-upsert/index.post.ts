// server/api/articles/bulk-upsert.post.ts

import { requirePermission } from '../../../utils/guard'
import { articleBulkService } from '../../../services/articleBulkService'
import { Errors, AppError } from '../../../utils/errors'
import ExcelJS from 'exceljs'
import type { BulkExcelRow } from '../../../../shared/types/articles'

const REQUIRED_HEADERS = ['co_art', 'precio_detal', 'precio_mayor', 'costo'] as const

export default defineEventHandler(async (event) => {
  try {
    const user = requirePermission(event, 'products:price:edit')

    const form = await readMultipartFormData(event)
    if (!form?.length) throw Errors.badRequest('No se recibió ningún archivo')

    const filePart = form.find(p => p.name === 'file')
    if (!filePart || !filePart.data) throw Errors.badRequest('Campo "file" requerido')

    const filename = filePart.filename || ''
    if (!filename.toLowerCase().endsWith('.xlsx')) throw Errors.badRequest('El archivo debe ser .xlsx')

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(filePart.data as any)

    const worksheet = workbook.worksheets[0]
    if (!worksheet) throw Errors.badRequest('El Excel no contiene hojas')

    const headerRow = worksheet.getRow(1)
    const headerMap = new Map<string, number>()

    headerRow.eachCell((cell, colNumber) => {
      const value = String(cell.value ?? '').trim().toLowerCase()
      if (value) headerMap.set(value, colNumber)
    })

    for (const required of REQUIRED_HEADERS) {
      if (!headerMap.has(required)) {
        throw Errors.validation(`Falta la columna "${required}" en el Excel`, {
          field: 'headers',
          received: Array.from(headerMap.keys()),
        })
      }
    }

    const colCoArt = headerMap.get('co_art')!
    const colPrecioDetal = headerMap.get('precio_detal')!
    const colPrecioMayor = headerMap.get('precio_mayor')!
    const colCosto = headerMap.get('costo')!

    const rows: BulkExcelRow[] = []

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return

      const coArtRaw = row.getCell(colCoArt).value
      const precioDetalRaw = row.getCell(colPrecioDetal).value
      const precioMayorRaw = row.getCell(colPrecioMayor).value
      const costoRaw = row.getCell(colCosto).value

      const isEmpty =
        (coArtRaw == null || String(coArtRaw).trim() === '') &&
        (precioDetalRaw == null || String(precioDetalRaw).trim() === '') &&
        (precioMayorRaw == null || String(precioMayorRaw).trim() === '') &&
        (costoRaw == null || String(costoRaw).trim() === '')

      if (isEmpty) return

      rows.push({
        rowNumber,
        co_art: coArtRaw == null ? '' : String(coArtRaw),
        precio_detal: extractCellValue(precioDetalRaw),
        precio_mayor: extractCellValue(precioMayorRaw),
        costo: extractCellValue(costoRaw),
      })
    })

    if (rows.length === 0) throw Errors.badRequest('El Excel no contiene filas de datos')

    const result = await articleBulkService.bulkUpsertFromExcel(rows, user.id)

    return {
      success: true,
      data: result,
      message: `Procesadas ${result.total} filas: ${result.updated.length} actualizadas, ${result.notFound.length} no encontradas, ${result.duplicates.length} duplicadas, ${result.invalid.length} inválidas, ${result.errors.length} errores`,
    }
  } catch (error: any) {
    console.error('Error en bulk upsert de artículos:', error)
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    throw Errors.internal('Error al procesar el Excel de artículos')
  }
})

function extractCellValue(raw: any): string | number | null {
  if (raw == null) return null
  if (typeof raw === 'number' || typeof raw === 'string') return raw
  if (typeof raw === 'object' && 'result' in raw) return extractCellValue(raw.result)
  if (typeof raw === 'object' && 'richText' in raw && Array.isArray(raw.richText)) {
    return raw.richText.map((rt: any) => rt.text ?? '').join('')
  }
  if (typeof raw === 'object' && 'text' in raw) return String(raw.text)
  return String(raw)
}