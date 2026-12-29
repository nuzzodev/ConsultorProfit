// server/api/users/me/preferences.put.ts
import { eq } from 'drizzle-orm'
import { requireAuth } from '../../../utils/guard'
import { localDb } from '../../../utils/localDb'
import { users } from '../../../database/schemaLocal'
import { Errors } from '../../../utils/errors'
import { setFontSizeCookie } from '../../../utils/fontSizeCookie'
import { isFontSize } from '~~/shared/utils/fontSize'

/**
 * Guarda las preferencias de apariencia del usuario autenticado.
 * No requiere permisos de administración: cada usuario cambia las suyas.
 */
export default defineEventHandler(async (event) => {
  const authUser = requireAuth(event)
  const body = await readBody(event)
  const fontSize = body?.fontSize

  if (!isFontSize(fontSize)) {
    throw Errors.validation('Tamaño de texto no válido', {
      field: 'fontSize',
      received: fontSize
    })
  }

  await localDb
    .update(users)
    .set({ fontSize, updatedAt: new Date() })
    .where(eq(users.id, authUser.id))

  setFontSizeCookie(event, fontSize)
  setHeader(event, 'Cache-Control', 'private, no-store, max-age=0')

  return {
    success: true,
    fontSize
  }
})
