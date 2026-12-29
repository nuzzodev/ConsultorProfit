import { requirePermission } from '../../../utils/guard'
import { consistencyService } from '../../../services/consistencyService'
import { Errors, AppError } from '../../../utils/errors'
import PDFDocument from 'pdfkit'
import { drawMagnifierIcon } from '../../../pdf/pdfBase'

export default defineEventHandler(async (event) => {
  try {
    // Solo administradores
    requirePermission(event, 'consistency:manage')
    
    // Obtener todos los huérfanos
    const orphans = await consistencyService.getAllOrphansForPDF()
    
    const totalOrphans = orphans.length
    
    // Crear documento PDFKit (LETTER Vertical)
    const doc = new PDFDocument({
      size: 'LETTER',
      layout: 'portrait',
      margin: 30,
      bufferPages: true
    })
    
    const chunks: Uint8Array[] = []
    doc.on('data', (chunk: Uint8Array) => chunks.push(chunk))
    
    const pdfPromise = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)
    })
    
    // --- ENCABEZADO ---
    doc.rect(30, 30, 552, 70).fill('#3B6E5C')
    
    const textStartX = drawMagnifierIcon(doc, 38, 38, 50, '#ffffff')
    
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20).text('REPORTE DE HUÉRFANOS', textStartX, 40)
    doc.fillColor('#D8C9B8').font('Helvetica').fontSize(10).text('CONSULTOR DE PRECIOS • CONSISTENCIA', textStartX, 65)
    
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10)
       .text(`FECHA: ${new Date().toLocaleDateString('es-VE')}`, 400, 50, { width: 170, align: 'right' })
    
    // --- RESUMEN ---
    doc.rect(30, 110, 552, 40).fillAndStroke('#F9ECE9', '#B4483C')
    doc.fillColor('#7A2E27').font('Helvetica-Bold').fontSize(12)
       .text(`TOTAL HUÉRFANOS: ${totalOrphans}`, 40, 123, { width: 532, align: 'center' })
    
    // --- TABLA DE HUÉRFANOS ---
    let infoY = 170
    
    doc.rect(30, infoY, 552, 28).fill('#6F5D4B')
    doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11)
    doc.text('CÓDIGO', 40, infoY + 7, { width: 130 })
    doc.text('PRECIO', 170, infoY + 7, { width: 90, align: 'right' })
    doc.text('MODIFICADO POR', 270, infoY + 7, { width: 180 })
    doc.text('DETECTADO', 450, infoY + 7, { width: 122, align: 'center' })
    
    let itemY = infoY + 28
    
    orphans.forEach((orphan, index) => {
      // Nueva página si es necesario
      if (itemY > 720) {
        doc.addPage({ size: 'LETTER', layout: 'portrait', margin: 30 })
        itemY = 40
        
        // Header en nueva página
        doc.rect(30, itemY, 552, 28).fill('#6F5D4B')
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11)
        doc.text('CÓDIGO', 40, itemY + 7, { width: 130 })
        doc.text('PRECIO', 170, itemY + 7, { width: 90, align: 'right' })
        doc.text('MODIFICADO POR', 270, itemY + 7, { width: 180 })
        doc.text('DETECTADO', 450, itemY + 7, { width: 122, align: 'center' })
        
        itemY += 28
      }
      
      // Fondo alternado
      if (index % 2 === 0) {
        doc.rect(30, itemY, 552, 30).fill('#F7F2EC')
      } else {
        doc.rect(30, itemY, 552, 30).fill('#ffffff')
      }
      
      doc.moveTo(30, itemY + 30).lineTo(582, itemY + 30).strokeColor('#D8C9B8').lineWidth(0.5).stroke()
      
      // Código
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#3B6E5C')
         .text(orphan.associationId, 40, itemY + 8, { width: 120, lineBreak: false })
      
      // Precio
      const price = parseFloat(orphan.price || '0')
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#231F1D')
         .text(`$ ${price.toFixed(2)}`, 170, itemY + 8, { width: 90, align: 'right' })
      
      // Modificado por
      const userName = orphan.userName 
        ? `${orphan.userName} ${orphan.userLastName || ''}`.trim()
        : 'N/A'
      doc.font('Helvetica').fontSize(9).fillColor('#6F5D4B')
         .text(userName, 270, itemY + 8, { width: 170, lineBreak: false })
      
      // Fecha detección
      const detectedDate = orphan.orphanDetectedAt 
        ? new Date(orphan.orphanDetectedAt).toLocaleDateString('es-VE')
        : 'N/A'
      doc.font('Helvetica').fontSize(9).fillColor('#6F5D4B')
         .text(detectedDate, 450, itemY + 8, { width: 122, align: 'center' })
      
      itemY += 30
    })
    
    // Si no hay huérfanos
    if (orphans.length === 0) {
      doc.rect(30, infoY + 28, 552, 60).fill('#E8EFEC')
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#3B6E5C')
         .text('✅ NO HAY HUÉRFANOS', 30, infoY + 50, { width: 552, align: 'center' })
    }
    
    // --- PIE DE PÁGINA ---
    const range = doc.bufferedPageRange()
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i)
      
      doc.moveTo(30, 770).lineTo(582, 770).strokeColor('#D8C9B8').lineWidth(0.5).stroke()
      
      doc.fillColor('#8C7862').font('Helvetica').fontSize(8)
         .text('Reporte Confidencial • Generado automáticamente por Consultor de Precios', 30, 775)
      
      doc.fillColor('#6F5D4B').font('Helvetica-Bold').fontSize(8)
         .text(`Página ${i + 1} de ${range.count}`, 457, 775, { width: 125, align: 'right' })
    }
    
    doc.end()
    
    const pdfBuffer = await pdfPromise
    
    setResponseHeaders(event, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="reporte_huerfanos.pdf"',
    })
    
    return pdfBuffer
    
  } catch (error: any) {
    console.error('Error generando PDF de huérfanos:', error)
    
    if (error instanceof AppError) throw error
    if (error?.statusCode) throw error
    
    throw Errors.internal('Error al generar el reporte PDF')
  }
})