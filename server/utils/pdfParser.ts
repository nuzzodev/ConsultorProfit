import { PDFParse } from 'pdf-parse'

export interface ParsedArticle {
  coArt: string
  cantidad: number
}

/**
 * Parsea un PDF de "Artículos con más ventas" del sistema de origen
 * y extrae los códigos de artículo con sus cantidades vendidas.
 * 
 * Formato esperado de cada línea:
 * UN   DESCRIPCION   CODIGO   #   CANTIDAD   MONTO   %
 * 
 * Ejemplo:
 * UN      CAUCHO 295/80 R22.5 SICURO T12 18L      C-295-80R225MI01        1 977,00 118.783.977,49 6,82161
 */
export async function parseSalesReport(buffer: Buffer): Promise<ParsedArticle[]> {
  let parser: PDFParse | null = null

  try {
    parser = new PDFParse({ data: buffer })
    const result = await parser.getText()

    if (!result?.text) {
      throw new Error('No se pudo extraer texto del PDF')
    }

    const articulos = extractArticlesFromText(result.text)

    if (!articulos.length) {
      throw new Error('El PDF no contiene artículos en el formato esperado')
    }

    return articulos
  } finally {
    if (parser) {
      await parser.destroy().catch(() => {})
    }
  }
}

/**
 * Aplica regex línea por línea al texto extraído
 */
function extractArticlesFromText(text: string): ParsedArticle[] {
  const lines = text.split('\n')
  const articlesMap = new Map<string, number>()

  // Regex: captura el código y la cantidad
  // UN   [descripcion]   [CODIGO]   [#]   [CANTIDAD]   [MONTO]   [%]
  const lineRegex = /^UN\s+(.+?)\s+([A-Z]-\S+)\s+\d+\s+([\d.,]+)\s+[\d.,]+\s+[\d.,]+$/

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line.startsWith('UN')) continue

    const match = line.match(lineRegex)
    if (!match) continue

    const coArt = match[2].trim()
    const cantidad = parseVenezuelanNumber(match[3])

    if (!coArt || isNaN(cantidad)) continue

    // Sumar si el artículo se repite
    const existing = articlesMap.get(coArt) || 0
    articlesMap.set(coArt, existing + cantidad)
  }

  return Array.from(articlesMap.entries()).map(([coArt, cantidad]) => ({
    coArt,
    cantidad
  }))
}

/**
 * Convierte números en formato venezolano a number
 * "977,00" → 977
 * "1.741.289.164,71" → 1741289164.71
 */
function parseVenezuelanNumber(str: string): number {
  if (!str) return NaN
  const cleaned = str.replace(/\./g, '').replace(',', '.')
  return parseFloat(cleaned)
}