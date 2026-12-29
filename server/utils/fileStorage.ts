import { promises as fs } from 'node:fs'
import { createReadStream } from 'node:fs'
import { join, extname, resolve } from 'node:path'
import { Errors } from './errors'

export type StorageKind = 'articles' | 'users'

export const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp'] as const
export const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
}

/**
 * Directorio raíz de storage, fuera de public/ (servido por endpoint autenticado)
 */
function getStorageRoot(): string {
  // resolve desde cwd para que funcione tanto en dev como en build
  return resolve(process.cwd(), 'server', 'storage')
}

export function getStorageDir(kind: StorageKind): string {
  return join(getStorageRoot(), kind)
}

/**
 * Asegura que el directorio exista
 */
async function ensureDir(kind: StorageKind): Promise<void> {
  await fs.mkdir(getStorageDir(kind), { recursive: true })
}

/**
 * Valida extensión y devuelve la normalizada (sin punto, lowercase)
 */
export function validateExtension(filename: string): string {
  const ext = extname(filename).replace('.', '').toLowerCase()
  if (!ext || !ALLOWED_EXT.includes(ext as any)) {
    throw Errors.badRequest(
      `Extensión no permitida. Usar: ${ALLOWED_EXT.join(', ')}`,
      { received: ext || '(sin extensión)' }
    )
  }
  return ext
}

/**
 * Valida tamaño del buffer
 */
export function validateSize(buffer: Buffer): void {
  if (buffer.length > MAX_SIZE_BYTES) {
    throw Errors.badRequest(
      `La imagen supera el máximo de ${MAX_SIZE_BYTES / 1024 / 1024} MB`,
      { sizeBytes: buffer.length, maxBytes: MAX_SIZE_BYTES }
    )
  }
  if (buffer.length === 0) {
    throw Errors.badRequest('El archivo está vacío')
  }
}

/**
 * Guarda el archivo en disco. Devuelve el filename final.
 */
export async function saveFile(
  kind: StorageKind,
  baseName: string,
  ext: string,
  buffer: Buffer
): Promise<string> {
  await ensureDir(kind)
  const filename = `${baseName}.${ext}`
  const filepath = join(getStorageDir(kind), filename)
  await fs.writeFile(filepath, buffer)
  return filename
}

/**
 * Borra un archivo si existe. Ignora errores si no existe.
 */
export async function deleteFileIfExists(
  kind: StorageKind,
  filename: string | null | undefined
): Promise<void> {
  if (!filename) return
  // Sanitizar: solo el basename, evitar path traversal
  const safe = filename.replace(/[/\\]/g, '')
  if (!safe) return

  const filepath = join(getStorageDir(kind), safe)
  try {
    await fs.unlink(filepath)
  } catch (err: any) {
    if (err.code !== 'ENOENT') {
      console.warn(`[fileStorage] No se pudo borrar ${filepath}:`, err.message)
    }
  }
}

/**
 * Devuelve un stream de lectura + content-type para servir por endpoint.
 * Tira 404 si no existe.
 */
export async function getFileStream(
  kind: StorageKind,
  filename: string
): Promise<{ stream: NodeJS.ReadableStream; contentType: string; size: number }> {
  const safe = filename.replace(/[/\\]/g, '')
  const filepath = join(getStorageDir(kind), safe)

  let stat
  try {
    stat = await fs.stat(filepath)
  } catch {
    throw Errors.notFound('Imagen no encontrada')
  }

  const ext = extname(safe).replace('.', '').toLowerCase()
  const contentType = MIME_BY_EXT[ext] || 'application/octet-stream'

  return {
    stream: createReadStream(filepath),
    contentType,
    size: stat.size
  }
}

/**
 * Construye el filename esperado según baseName (associationId o userId) y ext.
 * No toca disco, solo string.
 */
export function buildFilename(baseName: string, ext: string): string {
  return `${baseName}.${ext}`
}

/**
 * Dado un filename existente, devuelve su extensión (o null).
 * Útil para saber qué extensión tenía antes de reemplazar.
 */
export function getExtFromFilename(filename: string | null | undefined): string | null {
  if (!filename) return null
  const ext = extname(filename).replace('.', '').toLowerCase()
  return ext || null
}