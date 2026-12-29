// app/composables/users/useUserImage.ts
import { ref } from 'vue'

export function useUserImage() {
  const uploading = ref(false)
  const deleting = ref(false)

  /**
   * Sube una imagen para el usuario.
   * Devuelve el nuevo filename o null si falla.
   */
  const uploadUserImage = async (userId: number | string, file: File): Promise<string | null> => {
    uploading.value = true
    try {
      const form = new FormData()
      form.append('image', file)

      const res: any = await $fetch(`/api/users/${userId}/image`, {
        method: 'POST',
        body: form
        // NO setear Content-Type: el browser lo hace con el boundary correcto
      })

      return res?.data?.imgUrl ?? null
    } catch (err: any) {
      console.error('Error subiendo imagen de usuario:', err)
      throw err
    } finally {
      uploading.value = false
    }
  }

  /**
   * Elimina la imagen del usuario.
   */
  const deleteUserImage = async (userId: number | string): Promise<boolean> => {
    deleting.value = true
    try {
      await $fetch(`/api/users/${userId}/image`, { method: 'DELETE' })
      return true
    } catch (err: any) {
      console.error('Error eliminando imagen de usuario:', err)
      throw err
    } finally {
      deleting.value = false
    }
  }

  return {
    uploading,
    deleting,
    uploadUserImage,
    deleteUserImage
  }
}