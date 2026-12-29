// app/utils/alert.ts
import Swal from 'sweetalert2'

/**
 * 1. Alerta de Confirmación
 * Retorna true si el usuario confirma la acción, false en caso contrario.
 */
export const showConfirmAlert = async (
  title: string,
  text: string = '',
  confirmButtonText: string = 'Sí, continuar',
  cancelButtonText: string = 'Cancelar'
): Promise<boolean> => {
  if (!import.meta.client) return false

  const result = await Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    buttonsStyling: false,
    customClass: {
      confirmButton: 'btn btn-primary me-2',
      cancelButton: 'btn btn-secondary ms-2',
    },
  })

  return result.isConfirmed
}

/**
 * 2. Alerta de Espera / Carga (Loading)
 * Muestra un modal bloqueante con Spinner. Retorna la instancia o función para cerrarlo.
 */
export const showLoadingAlert = (
  title: string = 'Procesando...',
  text: string = 'Por favor espera un momento'
) => {
  if (!import.meta.client) return { close: () => {} }

  Swal.fire({
    title,
    text,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => {
      Swal.showLoading()
    },
  })

  return {
    close: () => Swal.close(),
  }
}

/**
 * 3. Alerta de Éxito
 * Desaparece automáticamente después de cierto tiempo o al hacer click.
 */
export const showSuccessAlert = async (
  title: string,
  text: string = '',
  timer: number = 2000
) => {
  if (!import.meta.client) return

  return await Swal.fire({
    title,
    text,
    icon: 'success',
    timer,
    timerProgressBar: true,
    showConfirmButton: timer === 0,
    confirmButtonText: 'Aceptar',
    buttonsStyling: false,
    customClass: {
      confirmButton: 'btn btn-success',
    },
  })
}

/**
 * 4. Alerta de Error
 * Muestra un mensaje descriptivo de fallo con botón de cierre.
 */
export const showErrorAlert = async (
  title: string = 'Error de Operación',
  text: string = 'Ha ocurrido un error inesperado.'
) => {
  if (!import.meta.client) return

  return await Swal.fire({
    title,
    text,
    icon: 'error',
    confirmButtonText: 'Entendido',
    buttonsStyling: false,
    customClass: {
      confirmButton: 'btn btn-secondary',
    },
  })
}