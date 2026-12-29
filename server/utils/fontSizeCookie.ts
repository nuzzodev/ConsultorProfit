// server/utils/fontSizeCookie.ts
import { getRequestProtocol, setCookie, type H3Event } from 'h3'
import type { FontSize } from '~~/shared/utils/fontSize'

export const FONT_SIZE_COOKIE_NAME = 'consultor-font-size'

/**
 * Cookie no sensible que evita el "flash" de tamaño de texto entre el HTML
 * inicial y la hidratación. La escribe el servidor (login / preferencias)
 * para que haya una única escritura por respuesta.
 */
export function setFontSizeCookie(event: H3Event, value: FontSize) {
  setCookie(event, FONT_SIZE_COOKIE_NAME, value, {
    httpOnly: false,
    secure: getRequestProtocol(event) === 'https',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
}
