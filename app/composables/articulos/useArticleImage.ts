// app/composables/articulos/useArticleImage.ts
export function useArticleImage() {
  const uploading = ref(false)
  const deleting = ref(false)

  const uploadArticleImage = async (
    associationId: string,
    file: File
  ): Promise<string | null> => {
    uploading.value = true
    try {
      const form = new FormData()
      form.append('image', file)

      const res: any = await $fetch(
        `/api/articles/${encodeURIComponent(associationId)}/image`,
        {
          method: 'POST',
          body: form
        }
      )

      return res?.data?.imgUrl ?? null
    } catch (err: any) {
      console.error('Error subiendo imagen de artículo:', err)
      throw err
    } finally {
      uploading.value = false
    }
  }

  const deleteArticleImage = async (associationId: string): Promise<boolean> => {
    deleting.value = true
    try {
      await $fetch(`/api/articles/${encodeURIComponent(associationId)}/image`, {
        method: 'DELETE'
      })
      return true
    } catch (err: any) {
      console.error('Error eliminando imagen de artículo:', err)
      throw err
    } finally {
      deleting.value = false
    }
  }

  return {
    uploading,
    deleting,
    uploadArticleImage,
    deleteArticleImage
  }
}