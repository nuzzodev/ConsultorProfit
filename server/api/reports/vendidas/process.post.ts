import { requirePermission } from '../../../utils/guard'
import { salesReportService } from '../../../services/salesReportService'
import { Errors, AppError } from '../../../utils/errors'

export default defineEventHandler(async (event) => {
  try {
    // Solo Admin y Gestor
    requirePermission(event, 'reports:sales:view')

    // Leer formato desde query params
    const query = getQuery(event)
    const format = (query.format === 'xlsx' ? 'xlsx' : 'pdf') as 'pdf' | 'xlsx'

    // Leer el archivo multipart
    const formData = await readMultipartFormData(event)

    if (!formData || !formData.length) {
      throw Errors.badRequest('No se recibió ningún archivo')
    }

    const filePart = formData.find(part => part.name === 'file')

    if (!filePart) {
      throw Errors.badRequest('El campo "file" es requerido')
    }

    if (filePart.type !== 'application/pdf') {
      throw Errors.badRequest('El archivo debe ser un PDF')
    }

    const MAX_SIZE = 5 * 1024 * 1024
    if (filePart.data.length > MAX_SIZE) {
      throw Errors.badRequest('El PDF no debe superar 5MB')
    }

    // Procesar según formato
    const result = await salesReportService.processReport(filePart.data, format)

    // Nombre del archivo
    const filename = `reporte_vendidas_${new Date().toISOString().slice(0, 10)}.${result.extension}`

    // Devolver archivo
    setResponseHeaders(event, {
      'Content-Type': result.contentType,
      'Content-Disposition': `inline; filename="${filename}"`
    })

    return result.buffer
  } catch (error: any) {
    console.error('Error procesando reporte de ventas:', error)

    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error

    throw Errors.internal('Error al procesar el reporte')
  }
})