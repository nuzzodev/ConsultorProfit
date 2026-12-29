// server/utils/localDb.ts
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schemaLocal from '../database/schemaLocal'

/**
 * Pool único por proceso.
 *
 * En desarrollo Nuxt recarga módulos (HMR) y puede crear varias instancias
 * de este archivo. Sin el singleton en globalThis, cada recarga abre un pool
 * nuevo y PostgreSQL termina rechazando conexiones ("too many clients").
 */
const globalForDb = globalThis as typeof globalThis & {
  __profitLocalPool?: Pool
}

function createPool(): Pool {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || '',
    max: Number(process.env.DATABASE_POOL_MAX) || 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    maxUses: 7_500,
    application_name: 'consultor-de-precios',
    statement_timeout: Number(process.env.DATABASE_STATEMENT_TIMEOUT_MS) || 30_000,
    query_timeout: Number(process.env.DATABASE_QUERY_TIMEOUT_MS) || 30_000
  })

  // CRÍTICO: pg emite 'error' en clientes inactivos cuando PostgreSQL
  // reinicia, corta la red o cierra una conexión. Sin este listener,
  // Node trata el evento como una excepción no capturada y tumba el
  // proceso completo (la app "se cae" y deja de responder).
  pool.on('error', (error) => {
    console.error('[localDb] Error en un cliente inactivo de PostgreSQL:', error.message)
  })

  return pool
}

const pool = globalForDb.__profitLocalPool ?? createPool()
globalForDb.__profitLocalPool = pool

// Crear instancia de Drizzle con PostgreSQL
export const localDb = drizzle(pool, { schema: schemaLocal })

// Función para cerrar el pool (útil en pruebas o al apagar el servidor)
export const closeLocalDb = async () => {
  if (globalForDb.__profitLocalPool === pool) {
    delete globalForDb.__profitLocalPool
  }
  await pool.end()
}
