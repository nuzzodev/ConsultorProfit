import type { AuthUser } from '../../shared/types/auth'
import type { ArticuloConPrecioLocal } from '../../shared/types/articles'
import { hasPermission } from '../../shared/utils/permissions'

/**
 * Oculta en el servidor los campos económicos que el rol no puede ver.
 * La UI decide qué columnas mostrar, pero la API NUNCA debe entregar
 * precios o costos a un rol sin permiso.
 *
 * Se conserva la forma del objeto (valores null) para no romper los
 * consumidores que ya esperan ArticuloConPrecioLocal.
 */
export function sanitizeArticulo(
  articulo: ArticuloConPrecioLocal,
  user: AuthUser
): ArticuloConPrecioLocal {
  const canViewPrice = hasPermission(user.role, 'products:price')
  const canViewMajor = hasPermission(user.role, 'products:major:view')
  const canViewCost = hasPermission(user.role, 'products:cost:view')
  const canViewAnyPrice = canViewPrice || canViewMajor || canViewCost

  return {
    ...articulo,
    price: canViewPrice ? articulo.price : null,
    majorPrice: canViewMajor ? articulo.majorPrice : null,
    costo: canViewCost ? articulo.costo : null,
    lastModBy: canViewAnyPrice ? articulo.lastModBy : null,
    lastModByName: canViewAnyPrice ? articulo.lastModByName : null,
    lastModAt: canViewAnyPrice ? articulo.lastModAt : null
  }
}

export function sanitizeArticulos(
  articulos: ArticuloConPrecioLocal[],
  user: AuthUser
): ArticuloConPrecioLocal[] {
  return articulos.map((articulo) => sanitizeArticulo(articulo, user))
}
