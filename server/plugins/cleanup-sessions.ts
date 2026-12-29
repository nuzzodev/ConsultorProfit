import { sessionService } from '../services/sessionService'

export default defineNitroPlugin((nitroApp) => {
  const runCleanup = () => {
    sessionService
      .cleanExpiredSessions()
      .then((count) => {
        if (count > 0) {
          console.log(`🧹 Limpieza de sesiones: ${count} expiradas eliminadas`)
        }
      })
      .catch((error) => {
        console.error('Error en limpieza de sesiones:', error)
      })
  }

  // Ejecutar limpieza al iniciar el servidor
  runCleanup()

  // Programar limpieza cada 6 horas
  const interval = setInterval(runCleanup, 6 * 60 * 60 * 1000)

  // Limpiar intervalo al cerrar el servidor
  nitroApp.hooks.hook('close', () => {
    clearInterval(interval)
  })
})
