// server/utils/profitConfig.ts
// Configuración para SQL Server Authentication
export const profitConfig: MSSQLConfig = {
  user: process.env.PROFIT_DB_USER || '',
  password: process.env.PROFIT_DB_PASSWORD || '',
  server: process.env.PROFIT_DB_SERVER || '',
  database: process.env.PROFIT_DB_NAME || '',
  options: {
    encrypt: false,
    trustServerCertificate: true,
    enableArithAbort: true,
    connectionTimeout: 15000,
    requestTimeout: 30000,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
}