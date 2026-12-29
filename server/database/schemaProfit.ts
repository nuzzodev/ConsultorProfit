// server/database/schemaProfit.ts
// ⚠️ SOLO TIPOS - No usar con drizzle-kit

export interface ArticuloConStock {
  co_art: string;
  art_des: string;
  des_color: string;
  cat_des: string;
  subl_des: string;
  lin_des: string;
  /** Stock actual (excluye almacén 90) */
  almacenamiento: number;
  /** Stock por llegar (solo almacén 90) */
  porLlegar: number;
  // Enriquecidos desde PostgreSQL (incluye costo)
  price?: number | null;
  majorPrice?: number | null;
  costo?: number | null;   // ← sigue en el DTO, pero se lee de local
}

export interface StockPorAlmacen {
  des_alma: string
  stock: number
}

export interface ArticuloFiltros {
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

export interface Paginacion {
  pagina: number
  porPagina: number
  total: number
  totalPaginas: number
  tieneAnterior: boolean
  tieneSiguiente: boolean
}

export interface RespuestaPaginada<T> {
  data: T[]
  paginacion: Paginacion
}

// ============ TIPOS PARA CATÁLOGOS ============

export interface CatalogoBasico {
  codigo: string
  descripcion: string
}

export interface Color extends CatalogoBasico {}
export interface LineaArticulo extends CatalogoBasico {}
export interface Almacen extends CatalogoBasico {}
export interface CategoriaArticulo extends CatalogoBasico {}
export interface SubLinea extends CatalogoBasico {}
export interface UnidadMedida extends CatalogoBasico {}
export interface Marca extends CatalogoBasico {}
export interface Modelo extends CatalogoBasico {}
export interface Impuesto extends CatalogoBasico {}
export interface TipoArticulo extends CatalogoBasico {}

export interface FiltroCatalogo {
  busqueda?: string
  activo?: boolean
  limit?: number
}

export interface RespuestaCatalogo<T> {
  data: T[]
  total: number
  timestamp: Date
}

export interface ArticuloMinimo {
  co_art: string
  art_des: string
}