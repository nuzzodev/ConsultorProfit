import sql from 'mssql'
import { profitConfig } from './profitConfig'

let pool: sql.ConnectionPool | null = null
let connecting: Promise<sql.ConnectionPool> | null = null

/**
 * Crea el pool de conexiones a Profit.
 *
 * El pool de `mssql` administra reconexiones por sí mismo. Solo escuchamos
 * el evento `error` para descartar la referencia si la conexión queda
 * inservible; no se ejecutan consultas de "salud" por cada request.
 */
function createPool(): sql.ConnectionPool {
  const newPool = new sql.ConnectionPool({
    ...profitConfig,
    pool: {
      max: 20,
      min: 2,
      idleTimeoutMillis: 30000,
      acquireTimeoutMillis: 10000,
      createTimeoutMillis: 10000
    }
  })

  newPool.on('error', (error) => {
    console.error('[Base de datos de origen] Error en el pool de conexiones:', error.message)
    if (pool === newPool) pool = null
  })

  return newPool
}

/**
 * Devuelve el pool compartido. Si no existe (o quedó desconectado), crea uno.
 * Varias llamadas concurrentes comparten la misma promesa de conexión.
 */
export async function getProfitPool(): Promise<sql.ConnectionPool> {
  if (pool?.connected) return pool

  if (!connecting) {
    connecting = createPool()
      .connect()
      .then((connectedPool) => {
        pool = connectedPool
        return connectedPool
      })
      .finally(() => {
        connecting = null
      })
  }

  return connecting
}

/**
 * Consultas SQL genéricas con parámetros.
 */
export async function profitQuery<T = any>(
  query: string,
  params: Record<string, any> = {}
): Promise<T[]> {
  const activePool = await getProfitPool()
  const request = activePool.request()

  Object.entries(params).forEach(([key, value]) => {
    request.input(key, value)
  })

  const result = await request.query(query)
  return result.recordset as T[]
}

/**
 * Ejecución de Stored Procedures.
 */
export async function profitExecute<T = any>(
  procedureName: string,
  params: Record<string, any> = {}
): Promise<T[]> {
  const activePool = await getProfitPool()
  const request = activePool.request()

  Object.entries(params).forEach(([key, value]) => {
    request.input(key, value)
  })

  const result = await request.execute(procedureName)
  return result.recordset as T[]
}

export async function closeProfitPool() {
  const current = pool
  pool = null

  if (!current) return

  try {
    await current.close()
  } catch {
    // El pool ya estaba cerrado o la conexión se perdió.
  }
}
