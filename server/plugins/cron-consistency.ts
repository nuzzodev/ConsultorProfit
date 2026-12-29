import { consistencyService } from '../services/consistencyService'

export default defineNitroPlugin((nitroApp) => {
  const config = useRuntimeConfig()
  
  // ✅ Verificar si el cron está habilitado
  const cronConfig = (config as any).consistencyCron
  
  if (!cronConfig?.enabled) {
    console.log('⏸️ Cron de consistencia deshabilitado')
    return
  }
  
  const schedule = cronConfig.schedule || '0 18 * * *' // 6 PM por defecto
  const maxRetries = cronConfig.maxRetries || 3
  const retryInterval = cronConfig.retryInterval || 3600000 // 1 hora
  
  console.log(`🕐 Cron de consistencia configurado: ${schedule}`)
  
  // ✅ Calcular próximo horario (6 PM)
  const getNextRunTime = (): Date => {
    const now = new Date()
    const next = new Date(now)
    next.setHours(18, 0, 0, 0) // 6 PM
    
    // Si ya pasó la hora de hoy, programar para mañana
    if (next <= now) {
      next.setDate(next.getDate() + 1)
    }
    
    return next
  }
  
  // ✅ Programar siguiente ejecución
  const scheduleNext = () => {
    const nextRun = getNextRunTime()
    const delay = nextRun.getTime() - Date.now()
    
    console.log(`🕐 Próxima verificación programada: ${nextRun.toLocaleString('es-VE')}`)
    
    setTimeout(async () => {
      await executeWithRetries()
      scheduleNext() // Programar la siguiente
    }, delay)
  }
  
  // ✅ Ejecutar con reintentos
  const executeWithRetries = async () => {
    console.log('🔍 Iniciando verificación nocturna de consistencia...')
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const report = await consistencyService.runVerification()
        
        console.log(`✅ Verificación exitosa:`)
        console.log(`   - Total: ${report.total}`)
        console.log(`   - Verificados: ${report.verified}`)
        console.log(`   - Huérfanos: ${report.orphans}`)
        console.log(`   - Duración: ${report.duration}`)
        
        if (report.orphans > 0) {
          console.warn(`⚠️ Se detectaron ${report.orphans} huérfano(s):`)
          report.orphanIds.forEach(id => console.warn(`   - ${id}`))
        }
        
        return // Éxito, salir del loop
      } catch (error: any) {
        console.error(`❌ Intento ${attempt}/${maxRetries} fallido:`, error.message)
        
        if (attempt < maxRetries) {
          console.log(`⏳ Reintentando en ${retryInterval / 60000} minuto(s)...`)
          await new Promise(resolve => setTimeout(resolve, retryInterval))
        } else {
          console.error(`❌ Verificación fallida después de ${maxRetries} intentos`)
          console.error('   El sistema de origen probablemente está apagado. Se reintentará mañana.')
        }
      }
    }
  }
  
  // ✅ Iniciar programación
  scheduleNext()
  
  // Limpiar al cerrar
  nitroApp.hooks.hook('close', () => {
    console.log('🛑 Cerrando cron de consistencia')
  })
})