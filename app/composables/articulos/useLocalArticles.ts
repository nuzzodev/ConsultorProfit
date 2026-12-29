import type {
  CreateLocalArticle,
  UpdateLocalArticle,
  ArticuloConPrecioLocal,
  FetchArticulosParams
} from '~~/shared/types/articles'
import type { Paginacion } from '~~/server/database/schemaProfit'

interface RespuestaArticulosPaginada {
  success: boolean
  data: ArticuloConPrecioLocal[]
  paginacion: Paginacion
}

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export const useLocalArticles = () => {
  const articles = ref<ArticuloConPrecioLocal[]>([])
  const pagination = ref<Paginacion>({
    pagina: 1,
    porPagina: 20,
    total: 0,
    totalPaginas: 0,
    tieneAnterior: false,
    tieneSiguiente: false
  })

  const loading = ref(false)
  const error = ref<string | null>(null)

  const filters = ref<FetchArticulosParams>({
    busqueda: '',
    linea: '',
    sublinea: '',
    color: '',
    categoria: '',
    almacen: '',
    soloConStock: true,
    pagina: 1,
    porPagina: 20,
    ordenarPor: 'art_des',
    direccionOrden: 'ASC'
  })

  // Identifica la última búsqueda lanzada. El buscador permite seguir
  // escribiendo mientras carga, así que una respuesta lenta de una
  // búsqueda anterior no debe sobrescribir los resultados más recientes.
  let requestSeq = 0

  /**
   * Obtener catálogo paginado con precios locales combinados
   */
  const fetchArticles = async (customParams?: Partial<FetchArticulosParams>) => {
    const requestId = ++requestSeq

    loading.value = true
    error.value = null

    if (customParams) {
      filters.value = { ...filters.value, ...customParams }
    }

    try {
      const response = await $fetch<RespuestaArticulosPaginada>(
        '/api/profit/articulos/buscar',
        { params: filters.value }
      )

      // Ignorar respuestas de búsquedas que ya quedaron obsoletas.
      if (requestId !== requestSeq) return

      if (response.success) {
        articles.value = response.data
        pagination.value = response.paginacion
      }
    } catch (err: any) {
      if (requestId !== requestSeq) return
      error.value = err.data?.message || err.message || 'Error al obtener artículos'
    } finally {
      if (requestId === requestSeq) {
        loading.value = false
      }
    }
  }

  /**
   * Crear precio local para un artículo.
   * El backend valida con validatePrice / validateMajorPrice.
   */
  const createArticle = async (data: CreateLocalArticle) => {
    loading.value = true
    error.value = null

    try {
      const response = await $fetch<ApiResponse<any>>('/api/articles', {
        method: 'POST',
        body: data
      })

      if (response.success) {
        await fetchArticles()
        return response.data
      }
    } catch (err: any) {
      error.value = err.data?.message || err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * Actualizar precio local existente.
   * El parámetro es el `associationId` (co_art), no un ID numérico.
   */
  const updateArticle = async (associationId: string, data: UpdateLocalArticle) => {
    loading.value = true
    error.value = null

    try {
      const response = await $fetch<ApiResponse<any>>(
        `/api/articles/${encodeURIComponent(associationId)}`,
        {
          method: 'PUT',
          body: data
        }
      )

      if (response.success) {
        await fetchArticles()
        return response.data
      }
    } catch (err: any) {
      error.value = err.data?.message || err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  /**
   * Cambiar de página directamente
   */
  const goToPage = (page: number) => {
    fetchArticles({ pagina: page })
  }

  return {
    articles,
    pagination,
    filters,
    loading,
    error,
    fetchArticles,
    createArticle,
    updateArticle,
    goToPage
  }
}