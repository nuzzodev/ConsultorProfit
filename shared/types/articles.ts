// shared/types/articles.ts

export interface LocalArticle {
  id: number
  associationId: string
  price: string | number
  majorPrice: string | number | null
  cost: string | number | null
  imgUrl: string | null
  lastModBy: number | null
  lastModAt: string | Date
  createdAt: string | Date
  updatedAt: string | Date
  userName?: string | null
  userLastName?: string | null
  isOrphan?: boolean
  lastVerifiedAt?: string | Date | null
  orphanDetectedAt?: string | Date | null
}

export interface CreateLocalArticle {
  associationId: string
  price: number
  majorPrice?: number | null
  cost?: number | null
  imgUrl?: string | null
  lastModBy?: number | null
}

export interface UpdateLocalArticle {
  price?: number
  majorPrice?: number | null
  cost?: number | null
  imgUrl?: string | null
  lastModBy?: number | null
}

export interface ArticuloConPrecioLocal {
  co_art: string
  art_des: string
  des_color: string
  cat_des: string
  subl_des: string
  lin_des: string
  almacenamiento: number
  porLlegar?: number
  localArticleId: number | null
  price: number | null
  majorPrice: number | null
  costo: number | null
  imgUrl: string | null
  lastModBy: number | null
  lastModByName: string | null
  lastModAt: string | Date | null
}

export interface FetchArticulosParams {
  busqueda?: string
  linea?: string
  sublinea?: string
  color?: string
  categoria?: string
  almacen?: string
  soloConStock?: boolean
  pagina?: number
  porPagina?: number
  ordenarPor?: string
  direccionOrden?: 'ASC' | 'DESC'
}

/* ==========================================
   BULK UPSERT (solo UPDATE)
   ========================================== */

export interface BulkExcelRow {
  rowNumber: number
  co_art: string
  /** Referencial: no se procesa, solo se conserva por si el gestor lo ve. */
  art_des?: string | null
  /** Opcional. Si viene vacío, NO se modifica el precio actual. */
  precio_detal: string | number | null
  precio_mayor: string | number | null
  costo: string | number | null
}

export interface BulkUpdatedItem {
  rowNumber: number
  co_art: string
  /** Precio final en DB (actual si no se tocó, nuevo si se actualizó). */
  price: number
  priceTouched: boolean
  /** Valor que tenía antes del proceso (para el reporte). */
  priceBefore: number
  majorPrice: number | null
  majorPriceTouched: boolean
  majorPriceBefore: number | null
  costo: number | null
  costoTouched: boolean
  costoBefore: number | null
}

export interface BulkNotFoundItem {
  rowNumber: number
  co_art: string
}

export interface BulkDuplicateItem {
  rowNumber: number
  co_art: string
  firstSeenAtRow: number
}

export interface BulkInvalidItem {
  rowNumber: number
  co_art: string | null
  reason: string
}

export interface BulkErrorItem {
  rowNumber: number
  co_art: string
  reason: string
}

export interface BulkUpsertResult {
  total: number
  updated: BulkUpdatedItem[]
  notFound: BulkNotFoundItem[]
  duplicates: BulkDuplicateItem[]
  invalid: BulkInvalidItem[]
  errors: BulkErrorItem[]
}