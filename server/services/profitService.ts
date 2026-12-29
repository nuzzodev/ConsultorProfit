import type {
  ArticuloConStock,
  LineaArticulo,
  Almacen,
  ArticuloFiltros,
  RespuestaPaginada,
  StockPorAlmacen,
  Color,
  CategoriaArticulo,
  SubLinea
} from '../database/schemaProfit'
import { localArticleService } from './localArticleService'
import { articulosRepo } from '../repositories/profit/articulosRepo'
import { catalogosRepo } from '../repositories/profit/catalogosRepo'
import { stockRepo } from '../repositories/profit/stockRepo'
import type { ArticuloConPrecioLocal } from '../../shared/types/articles'

export class ProfitService {

  /**
   * Enriquecer artículos de Profit con datos locales (PostgreSQL).
   * El costo ya NO viene de Profit: se lee de la tabla `articles` local.
   */
  private async enriquecerConPrecios(articulos: ArticuloConStock[]): Promise<ArticuloConPrecioLocal[]> {
    if (!articulos?.length) return []

    const articulosValidos = articulos.filter(art => {
      if (!art) return false
      if (art.co_art == null) return false
      const clean = String(art.co_art).trim()
      return clean !== ''
    })

    if (!articulosValidos.length) {
      console.warn('[ProfitService] Todos los artículos vinieron sin co_art válido')
      return []
    }

    const descartados = articulos.length - articulosValidos.length
    if (descartados > 0) {
      console.warn(`[ProfitService] ${descartados} artículo(s) descartado(s) por co_art inválido`)
    }

    const associationIds = articulosValidos.map(art => String(art.co_art).trim())

    const preciosLocales = await localArticleService.getArticlesByAssociationIds(associationIds)

    const preciosMap = new Map(
      (preciosLocales || [])
        .filter(item => item?.associationId != null)
        .map(item => [String(item.associationId).trim(), item])
    )

    return articulosValidos.map(art => {
      const coArtClean = String(art.co_art).trim()
      const local = preciosMap.get(coArtClean)

      let lastModByName: string | null = null
      if (local && (local.userName || local.userLastName)) {
        const nombre = String(local.userName ?? '').trim()
        const apellido = String(local.userLastName ?? '').trim()
        const nombreCompleto = `${nombre} ${apellido}`.trim()
        lastModByName = nombreCompleto !== '' ? nombreCompleto : null
      }

      return {
        ...art,
        localArticleId: local?.id ?? null,
        price: local?.price != null ? Number(local.price) : null,
        majorPrice: local?.majorPrice != null ? Number(local.majorPrice) : null,
        // ✅ Costo ahora viene de local
        costo: local?.cost != null ? Number(local.cost) : null,
        imgUrl: local?.imgUrl ?? null,
        lastModBy: local?.lastModBy ?? null,
        lastModByName,
        lastModAt: local?.lastModAt ?? null,
      }
    })
  }

  async buscarArticulos(filtros: ArticuloFiltros): Promise<RespuestaPaginada<ArticuloConPrecioLocal>> {
    const page = Math.max(1, Number(filtros.pagina) || 1)
    const limit = Math.min(100, Math.max(1, Number(filtros.porPagina) || 20))

    const [articulosProfit, total] = await Promise.all([
      articulosRepo.buscarArticulos(filtros),
      articulosRepo.contarArticulos(filtros)
    ])

    const totalPaginas = Math.ceil(total / limit)

    const articulosEnriquecidos = await this.enriquecerConPrecios(articulosProfit)

    return {
      data: articulosEnriquecidos,
      paginacion: {
        pagina: page,
        porPagina: limit,
        total,
        totalPaginas,
        tieneAnterior: page > 1,
        tieneSiguiente: page < totalPaginas
      }
    }
  }

  async obtenerTodosArticulosParaReporte(filtros: Omit<ArticuloFiltros, 'pagina' | 'porPagina'>): Promise<ArticuloConPrecioLocal[]> {
    const articulosProfit = await articulosRepo.obtenerTodosArticulosParaReporte(filtros)

    if (!articulosProfit?.length) return []

    return await this.enriquecerConPrecios(articulosProfit)
  }

  async getArticuloConPrecio(coArt: string): Promise<ArticuloConPrecioLocal | null> {
    const articulo = await articulosRepo.getArticulo(coArt)

    if (!articulo) return null

    const enriquecidos = await this.enriquecerConPrecios([articulo])
    return enriquecidos[0] || null
  }

  async getStockArticulo(coArt: string): Promise<StockPorAlmacen[]> {
    return await stockRepo.getStockArticulo(coArt)
  }

  async getLineas(): Promise<LineaArticulo[]> {
    return await catalogosRepo.getLineas()
  }

  async getAlmacenes(): Promise<Almacen[]> {
    return await catalogosRepo.getAlmacenes()
  }

  async getColores(): Promise<Color[]> {
    return await catalogosRepo.getColores()
  }

  async getCategorias(): Promise<CategoriaArticulo[]> {
    return await catalogosRepo.getCategorias()
  }

  async getSubLineas(linea?: string): Promise<SubLinea[]> {
    return await catalogosRepo.getSubLineas(linea)
  }
}

export const profitService = new ProfitService()