import Swal from 'sweetalert2'

export const useSwal = () => {
  const { $swal } = useNuxtApp()
  return ($swal as typeof Swal) || Swal
}