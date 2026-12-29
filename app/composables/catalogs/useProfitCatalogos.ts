import type { CatalogoBasico } from '~~/server/database/schemaProfit'

export interface CatalogosResponse {
  success: boolean
  data: {
    colores: CatalogoBasico[]
    categorias: CatalogoBasico[]
    lineas: CatalogoBasico[]
    sublineas: CatalogoBasico[]
    almacenes: CatalogoBasico[]
  }
  timestamp: string
}

export interface CatalogoResponse {
  success: boolean
  data: CatalogoBasico[]
  timestamp: string
}

export const useProfitCatalogos = () => {
  const lineas = ref<CatalogoBasico[]>([])
  const sublineas = ref<CatalogoBasico[]>([])
  const colores = ref<CatalogoBasico[]>([])
  const categorias = ref<CatalogoBasico[]>([])
  const almacenes = ref<CatalogoBasico[]>([])

  const loadingCatalogos = ref(false)
  const errorCatalogos = ref<string | null>(null)

  const fetchCatalogos = async () => {
    loadingCatalogos.value = true
    errorCatalogos.value = null

    try {
      const response = await $fetch<CatalogosResponse>('/api/profit/catalogos')

      if (response.success && response.data) {
        lineas.value = response.data.lineas || []
        colores.value = response.data.colores || []
        categorias.value = response.data.categorias || []
        almacenes.value = response.data.almacenes || []
      }
    } catch (err: any) {
      errorCatalogos.value = err.data?.message || err.message || 'Error al cargar catálogos'
      await showErrorAlert(
        'Error al cargar catálogos',
        'No se pudieron consultar los filtros de búsqueda.'
      )
    } finally {
      loadingCatalogos.value = false
    }
  }

  const fetchSublineas = async (lineaCodigo: string) => {
    if (!lineaCodigo) {
      sublineas.value = []
      return
    }

    try {
      const response = await $fetch<CatalogoResponse>('/api/profit/catalogos/sublineas', {
        params: { linea: lineaCodigo }
      })

      sublineas.value = response.data || []
    } catch (err: any) {
      await showErrorAlert(
        'Error de conexión',
        'No se pudieron obtener las sub-líneas correspondientes.'
      )
    }
  }

  const clearSublineas = () => {
    sublineas.value = []
  }

  return {
    lineas,
    sublineas,
    colores,
    categorias,
    almacenes,
    loadingCatalogos,
    errorCatalogos,
    fetchCatalogos,
    fetchSublineas,
    clearSublineas
  }
}