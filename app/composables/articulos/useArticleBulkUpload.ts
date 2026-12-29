// app/composables/articulos/useArticleBulkUpload.ts
import type { BulkUpsertResult } from '~~/shared/types/articles'

interface BulkUpsertApiResponse {
  success: boolean
  data: BulkUpsertResult
  message: string
}

export const useArticleBulkUpload = () => {
  const uploading = ref(false)
  const error = ref<string | null>(null)
  const result = ref<BulkUpsertResult | null>(null)

  /**
   * Sube un Excel (.xlsx) al endpoint de actualización masiva.
   * Devuelve el reporte o lanza el error.
   */
  const uploadExcel = async (file: File): Promise<BulkUpsertResult> => {
    uploading.value = true
    error.value = null
    result.value = null

    try {
      const form = new FormData()
      form.append('file', file)

      const res = await $fetch<BulkUpsertApiResponse>(
        '/api/articles/bulk-upsert',
        {
          method: 'POST',
          body: form,
        }
      )

      result.value = res.data
      return res.data
    } catch (err: any) {
      error.value =
        err?.data?.message || err?.message || 'Error al procesar el Excel'
      throw err
    } finally {
      uploading.value = false
    }
  }

  const reset = () => {
    uploading.value = false
    error.value = null
    result.value = null
  }

  return {
    uploading,
    error,
    result,
    uploadExcel,
    reset,
  }
}