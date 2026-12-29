import type { ArticuloConPrecioLocal } from '~~/shared/types/articles'
import type { StockPorAlmacen } from '~~/server/database/schemaProfit'

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export const useProfitArticles = () => {
  const article = ref<ArticuloConPrecioLocal | null>(null)
  const stockDetails = ref<StockPorAlmacen[]>([])

  const loadingArticle = ref(false)
  const loadingStock = ref(false)

  const errorArticle = ref<string | null>(null)
  const errorStock = ref<string | null>(null)

  /**
   * Obtiene un artículo enriquecido desde Profit (con precios locales).
   * Lanza si no existe (404 del backend).
   */
  const fetchArticleByCode = async (coArt: string): Promise<ArticuloConPrecioLocal | null> => {
    loadingArticle.value = true
    errorArticle.value = null

    try {
      const res = await $fetch<ApiResponse<ArticuloConPrecioLocal>>(
        `/api/profit/articulos/${encodeURIComponent(coArt)}`
      )
      article.value = res.data
      return res.data
    } catch (err: any) {
      errorArticle.value =
        err?.data?.message || err?.message || 'Error al obtener el artículo'
      article.value = null
      throw err
    } finally {
      loadingArticle.value = false
    }
  }

  /**
   * Obtiene el desglose de stock por almacén para un artículo.
   */
  const fetchStockByCode = async (coArt: string): Promise<StockPorAlmacen[]> => {
    loadingStock.value = true
    errorStock.value = null

    try {
      const res = await $fetch<ApiResponse<StockPorAlmacen[]>>(
        `/api/profit/articulos/${encodeURIComponent(coArt)}/stock`
      )
      stockDetails.value = res.data || []
      return stockDetails.value
    } catch (err: any) {
      errorStock.value =
        err?.data?.message || err?.message || 'Error al obtener stock por almacén'
      stockDetails.value = []
      throw err
    } finally {
      loadingStock.value = false
    }
  }

  return {
    article,
    stockDetails,
    loadingArticle,
    loadingStock,
    errorArticle,
    errorStock,
    fetchArticleByCode,
    fetchStockByCode
  }
}