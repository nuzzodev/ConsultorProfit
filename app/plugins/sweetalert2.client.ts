// plugins/sweetalert2.client.ts
import Swal from 'sweetalert2'

export default defineNuxtPlugin(() => {
  // Instancia preconfigurada adaptada al tema de la aplicación
  const swalBs5 = Swal.mixin({
    customClass: {
      confirmButton: 'btn btn-primary me-2',
      cancelButton: 'btn btn-secondary',
      popup: 'shadow-lg rounded-3',
      title: 'swal-title',
      htmlContainer: 'swal-text',
      icon: 'swal-icon-custom'
    },
    buttonsStyling: false,
    // Configuraciones adicionales para mantener consistencia
    background: '#FDFBF8',
    color: '#231F1D',
    confirmButtonColor: '#3B6E5C',
    cancelButtonColor: '#6F5D4B',
    iconColor: '#3B6E5C',
    timerProgressBar: true
  })

  return {
    provide: {
      swal: swalBs5
    }
  }
})