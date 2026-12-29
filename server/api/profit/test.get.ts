// server/api/profit/test.get.ts
import { profitQuery, getProfitPool } from '~~/server/utils/profitDb'

export default defineEventHandler(async () => {
  try {
    // Probar conexión básica
    const pool = await getProfitPool()
    
    // Consulta simple para verificar
    const result = await pool.request().query('SELECT @@VERSION as version')
    
    return {
      success: true,
      message: 'Conexión a la base de datos exitosa',
      serverVersion: result.recordset[0]?.version,
      timestamp: new Date().toISOString()
    }
    
  } catch (error: any) {
    console.error('Error al conectar con la base de datos:', error)
    throw createError({
      statusCode: 500,
      message: `Error de conexión a la base de datos: ${error.message}`
    })
  }
})