// server/middleware/auditLogger.ts
import { localDb } from '~~/server/utils/localDb'
import { audit } from '~~/server/database/schemaLocal'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'

// Códigos de color ANSI para la consola de Node.js
const COLORS = {
  reset: '\x1b[0m',
  blue: '\x1b[34m',         // Consultas (GET)
  yellow: '\x1b[33m',       // Ediciones (PUT, PATCH)
  green: '\x1b[32m',        // Creaciones (POST)
  orange: '\x1b[38;5;208m', // Eliminaciones (DELETE)
  red: '\x1b[31m',          // Errores de acceso (401, 403, 500)
  gray: '\x1b[90m'          // Metadata (IP, Hora)
}

// ============================================================
// CONFIGURACIÓN DEL LOG EN ARCHIVO
// ============================================================
const LOG_DIR = join(process.cwd(), 'logs')

/**
 * Devuelve la fecha en formato YYYY-MM-DD (para nombre de archivo)
 */
const getDateStamp = (date = new Date()): string => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Devuelve la hora en formato HH:MM:SS
 */
const getTimeStamp = (date = new Date()): string => {
  return date.toLocaleTimeString('es-VE', { hour12: false })
}

/**
 * Asegura que exista la carpeta /logs
 */
const ensureLogDir = async (): Promise<void> => {
  try {
    await fs.mkdir(LOG_DIR, { recursive: true })
  } catch {
    // Si falla, no rompemos la request
  }
}

/**
 * Escribe una línea en el archivo del día (append, sin colores ANSI)
 */
const writeLogLine = async (line: string): Promise<void> => {
  try {
    await ensureLogDir()
    const file = join(LOG_DIR, `${getDateStamp()}.log`)
    await fs.appendFile(file, line + '\n', 'utf8')
  } catch (err) {
    console.error(`${COLORS.red}[LOG FILE ERROR]${COLORS.reset}`, err)
  }
}

/**
 * Construye la línea de texto plano (sin colores) para el archivo
 */
const buildLogLine = (params: {
  time: string
  method: string
  path: string
  statusCode: number
  ip: string
  originType: string
}): string => {
  const { time, method, path, statusCode, ip, originType } = params
  return `[${time}] ${method.padEnd(6)} ${path} | ${originType} ${ip} | status=${statusCode}`
}

// ============================================================
// MIDDLEWARE
// ============================================================
export default defineEventHandler((event) => {
  const method = event.method.toUpperCase()
  const path = event.path

  // 1. Ignorar archivos estáticos, imágenes e internas de Nuxt
  if (path.startsWith('/_nuxt') || path.includes('.')) return

  // 2. Extraer IP y determinar el origen
  const cfIp = getHeader(event, 'cf-connecting-ip')
  const localIp =
    getHeader(event, 'x-forwarded-for') || event.node.req.socket.remoteAddress
  const ip = String(cfIp || localIp || 'Desconocida')
  const originType = cfIp ? 'Cloudflare' : 'Red Local'
  const time = getTimeStamp()

  // 3. Imprimir en pantalla con colores (Consola)
  let color = COLORS.blue // Por defecto Azul para Consultas (GET)

  if (method === 'POST') color = COLORS.green
  else if (method === 'PUT' || method === 'PATCH') color = COLORS.yellow
  else if (method === 'DELETE') color = COLORS.orange

  const iconOrigin = originType === 'Cloudflare' ? '🌐' : '🏠'
  console.log(
    `${COLORS.gray}[${time}]${COLORS.reset} ${color}${method.padEnd(6)}${COLORS.reset} ${path} ${COLORS.gray}| ${iconOrigin} ${ip}${COLORS.reset}`
  )

  // 4. Hook al finalizar la petición para auditar, loggear y detectar errores
  event.node.res.on('finish', async () => {
    const statusCode = event.node.res.statusCode

    // 4.1 Imprimir alerta en consola si hubo error.
    //     /api/auth/me sin sesión devuelve 401 en cada carga inicial:
    //     es esperado y no debe parecer una falla del sistema.
    const isExpectedSessionProbe =
      statusCode === 401 && path === '/api/auth/me'

    if (statusCode >= 400 && !isExpectedSessionProbe) {
      console.log(
        `${COLORS.red}  └─ ⚠️ ALERTA STATUS ${statusCode} en ${path} (${ip})${COLORS.reset}`
      )
    }

    // 4.2 Escribir SIEMPRE en el archivo del día (todas las peticiones)
    const fileLine = buildLogLine({
      time,
      method,
      path,
      statusCode,
      ip,
      originType
    })
    await writeLogLine(fileLine)

    // 4.3 Guardar en DB ÚNICAMENTE mutaciones
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)

    if (isMutation) {
      try {
        const userId = event.context.user?.id || null

        await localDb.insert(audit).values({
          userId,
          method,
          path,
          ip,
          originType,
          statusCode,
          createdAt: new Date()
        })
      } catch (err) {
        console.error(
          `${COLORS.red}[AUDIT DB ERROR] No se pudo guardar el registro:${COLORS.reset}`,
          err
        )
      }
    }
  })
})