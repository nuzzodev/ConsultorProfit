// server/api/articles/bulk-upsert/template.get.ts

import { requirePermission } from '../../../utils/guard'
import { articleBulkService } from '../../../services/articleBulkService'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    requirePermission(event, 'products:price:edit')

    const buffer = await articleBulkService.generateTemplate()

    setResponseHeaders(event, {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="plantilla_actualizacion_articulos.xlsx"',
      'Content-Length': String(buffer.length),
    })

    return buffer
  } catch (error: any) {
    console.error('Error generando plantilla Excel:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al generar la plantilla')
  }
})