import { createHash, randomBytes } from 'crypto'
import { localDb } from '../utils/localDb'
import { sessions, users, roles } from '../database/schemaLocal'
import { eq, and, gt, lt } from 'drizzle-orm'
import {
  DEFAULT_FONT_SIZE,
  isFontSize,
  type FontSize
} from '~~/shared/utils/fontSize'

export interface SessionInfo {
  sessionId: number
  userId: number
  userName: string
  userLastName: string
  userIdCard: string
  userRoleId: number
  userRole: string | null
  userImgUrl: string | null
  userFontSize: FontSize
  userIsActive: boolean
  expiresAt: Date
  lastUsedAt: Date
}

interface CachedSession {
  session: SessionInfo
  cachedAt: number
}

/** Una sesión validada se reutiliza durante este tiempo. */
const SESSION_CACHE_TTL_MS = 15_000

/**
 * Si PostgreSQL falla justo después de una validación exitosa, seguimos
 * aceptando la sesión cacheada durante esta ventana corta. Evita que un
 * hipo de la DB desloguee a todo el mundo.
 */
const SESSION_CACHE_GRACE_MS = 60_000

/** No escribimos lastUsedAt en cada request; como máximo cada 5 minutos. */
const LAST_USED_UPDATE_INTERVAL_MS = 5 * 60_000

export class SessionService {
  private cache = new Map<string, CachedSession>()
  private inFlight = new Map<string, Promise<SessionInfo | null>>()

  /**
   * Crear una nueva sesión para un usuario
   */
  async createSession(
    userId: number,
    metadata?: { ip?: string; userAgent?: string }
  ): Promise<string> {
    // 1. Generar token aleatorio seguro (48 bytes = 64 caracteres base64url)
    const token = randomBytes(48).toString('base64url')

    // 2. Hash del token para guardar en DB (nunca guardamos el token original)
    const tokenHash = createHash('sha256').update(token).digest('hex')

    // 3. Expiración: 12 horas
    const expiresAt = new Date()
    expiresAt.setHours(expiresAt.getHours() + 12)

    // 4. Guardar en base de datos
    await localDb.insert(sessions).values({
      userId,
      tokenHash,
      expiresAt,
      ip: metadata?.ip || null,
      userAgent: metadata?.userAgent || null
    })

    // 5. Devolver token original (solo se muestra una vez al cliente)
    return token
  }

  /**
   * Validar un token de sesión.
   *
   * - Deduplica validaciones concurrentes del mismo token (single-flight).
   * - Cachea el resultado unos segundos para no consultar la DB en cada
   *   request (SSR + API + assets disparan varias peticiones a la vez).
   * - Si la DB falla, usa la última validación cacheada durante una
   *   ventana de gracia; si no hay, relanza el error para que el
   *   middleware responda 503 sin borrar la cookie.
   */
  async validateSession(token: string): Promise<SessionInfo | null> {
    if (!token || token.length < 32) {
      return null
    }

    const tokenHash = createHash('sha256').update(token).digest('hex')
    const now = Date.now()

    const cached = this.cache.get(tokenHash)
    if (cached && now - cached.cachedAt < SESSION_CACHE_TTL_MS) {
      return cached.session
    }

    // Si ya hay una validación en curso para este token, compartirla.
    const pending = this.inFlight.get(tokenHash)
    if (pending) {
      return pending
    }

    const validation = this.fetchAndCacheSession(tokenHash, cached)
      .finally(() => {
        this.inFlight.delete(tokenHash)
      })

    this.inFlight.set(tokenHash, validation)
    return validation
  }

  private async fetchAndCacheSession(
    tokenHash: string,
    cached?: CachedSession
  ): Promise<SessionInfo | null> {
    try {
      // 1. Buscar sesión válida en DB (inner join con users para datos actualizados)
      const [session] = await localDb
        .select({
          sessionId: sessions.id,
          userId: sessions.userId,
          userName: users.name,
          userLastName: users.lastName,
          userIdCard: users.idCard,
          userRoleId: users.roleId,
          userRole: roles.name,
          userImgUrl: users.imgUrl,
          userFontSize: users.fontSize,
          userIsActive: users.isActive,
          expiresAt: sessions.expiresAt,
          lastUsedAt: sessions.lastUsedAt
        })
        .from(sessions)
        .innerJoin(users, eq(sessions.userId, users.id))
        .leftJoin(roles, eq(users.roleId, roles.id))
        .where(
          and(
            eq(sessions.tokenHash, tokenHash),
            gt(sessions.expiresAt, new Date())
          )
        )
        .limit(1)

      if (!session) {
        this.cache.delete(tokenHash)
        return null
      }

      const normalized: SessionInfo = {
        ...session,
        userFontSize: isFontSize(session.userFontSize)
          ? session.userFontSize
          : DEFAULT_FONT_SIZE
      }

      this.cache.set(tokenHash, {
        session: normalized,
        cachedAt: Date.now()
      })

      // 2. Actualizar lastUsedAt sin bloquear la request y como máximo
      //    cada 5 minutos. Antes se hacía en el 10% de los requests, lo
      //    que generaba escrituras innecesarias y presión sobre el pool.
      const lastUsed = session.lastUsedAt
        ? session.lastUsedAt.getTime()
        : 0

      if (Date.now() - lastUsed > LAST_USED_UPDATE_INTERVAL_MS) {
        void localDb
          .update(sessions)
          .set({ lastUsedAt: new Date() })
          .where(eq(sessions.id, session.sessionId))
          .catch(() => {
            // Si falla la actualización, no es crítico
          })
      }

      return normalized
    } catch (error) {
      // La DB no respondió. Si tenemos una validación reciente, seguimos
      // operando con ella durante la ventana de gracia.
      if (cached && Date.now() - cached.cachedAt < SESSION_CACHE_GRACE_MS) {
        console.warn(
          '[sessionService] PostgreSQL no disponible; usando sesión cacheada'
        )
        return cached.session
      }

      throw error
    }
  }

  /**
   * Destruir una sesión (logout)
   */
  async destroySession(token: string): Promise<void> {
    if (!token) return

    const tokenHash = createHash('sha256').update(token).digest('hex')

    // Invalidar primero la caché local para que el token deje de servir
    // en este proceso incluso si la DB tarda o falla.
    this.cache.delete(tokenHash)
    this.inFlight.delete(tokenHash)

    await localDb
      .delete(sessions)
      .where(eq(sessions.tokenHash, tokenHash))
  }

  /**
   * Destruir todas las sesiones de un usuario (logout de todos los dispositivos)
   */
  async destroyAllUserSessions(userId: number): Promise<void> {
    for (const [key, entry] of this.cache) {
      if (entry.session.userId === userId) {
        this.cache.delete(key)
      }
    }

    await localDb
      .delete(sessions)
      .where(eq(sessions.userId, userId))
  }

  /**
   * Obtener sesiones activas de un usuario (para panel de admin)
   */
  async getUserActiveSessions(userId: number) {
    return await localDb
      .select({
        id: sessions.id,
        createdAt: sessions.createdAt,
        lastUsedAt: sessions.lastUsedAt,
        expiresAt: sessions.expiresAt,
        ip: sessions.ip,
        userAgent: sessions.userAgent
      })
      .from(sessions)
      .where(
        and(
          eq(sessions.userId, userId),
          gt(sessions.expiresAt, new Date())
        )
      )
      .orderBy(sessions.lastUsedAt)
  }

  /**
   * Limpiar sesiones expiradas (ejecutar en job nocturno o cada X tiempo)
   */
  async cleanExpiredSessions(): Promise<number> {
    const now = Date.now()

    for (const [key, entry] of this.cache) {
      if (entry.session.expiresAt.getTime() <= now) {
        this.cache.delete(key)
      }
    }

    const result = await localDb
      .delete(sessions)
      .where(lt(sessions.expiresAt, new Date()))

    return result.rowCount || 0
  }
}

// Exportar instancia única (singleton)
export const sessionService = new SessionService()
