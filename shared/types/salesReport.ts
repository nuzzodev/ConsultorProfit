// shared/types/salesReport.ts

/**
 * Fila cruda extraída del PDF de ventas
 */
export interface SalesReportRawRow {
  rowNumber: number
  articulo: string          // texto tal cual viene en el PDF (puede venir truncado)
  cantidad: number          // unidades vendidas
  montoBase: number
  totalPct: number
}

/**
 * Estado de resolución del artículo contra la base de datos de origen
 */
export type MatchStatus = 'OK' | 'AMBIGUO' | 'NO_ENCONTRADO'

/**
 * Coincidencia individual devuelta por la búsqueda en la base de datos de origen
 */
export interface ArticuloMatch {
  coArt: string
  artDes: string
}

/**
 * Fila final enriquecida que se pinta en el PDF de salida
 */
export interface SalesReportEnrichedRow {
  rowNumber: number
  articuloOriginal: string
  coArt: string | null
  artDes: string | null
  unidadesVendidas: number
  existenciaActual: number | null       // stock sin almacén 90
  porLlegar: number | null              // stock almacén 90
  promedioTrimestral: number | null     // unidadesVendidas / 3
  stockNecesarioTrimestral: number | null  // existenciaActual - promedioTrimestral
  matchStatus: MatchStatus
  coincidencias?: ArticuloMatch[]       // solo cuando AMBIGUO
}

/**
 * Resultado completo listo para generar el PDF
 */
export interface SalesReportResult {
  fechaCreacion: Date
  generadoPor: string
  totalFilas: number
  filasOk: number
  filasAmbiguas: number
  filasNoEncontradas: number
  rows: SalesReportEnrichedRow[]
}