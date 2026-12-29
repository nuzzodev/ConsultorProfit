export default defineCachedEventHandler(
  async () => {
    try {
      const data = await $fetch<{
        promedio: number
        fechaActualizacion: string
      }>('https://ve.dolarapi.com/v1/dolares/oficial')

      return {
        success: true,
        promedio: data.promedio,
        fechaActualizacion: data.fechaActualizacion
      }
    } catch (error) {
      console.error('Error al obtener tasa del dólar:', error)
      
      return {
        success: false,
        promedio: null,
        fechaActualizacion: null,
        message: 'No se pudo obtener la tasa del dólar'
      }
    }
  },
  {
    maxAge: 600,
    name: 'dolar-oficial'
  }
)