import { Errors } from './errors'

/**
 * Utilidades de validación para inputs de la API
 */

export function validateString(
  value: any, 
  maxLength: number, 
  fieldName: string
): string {
  if (value === undefined || value === null || value === '') {
    return ''
  }
  
  if (typeof value !== 'string') {
    throw Errors.validation(`${fieldName} debe ser texto`, {
      field: fieldName,
      expected: 'string',
      received: typeof value
    })
  }
  
  const trimmed = value.trim()
  
  if (trimmed.length > maxLength) {
    throw Errors.validation(`${fieldName} excede ${maxLength} caracteres`, {
      field: fieldName,
      maxLength,
      actualLength: trimmed.length
    })
  }
  
  return trimmed
}
/**
 * Valida un precio mayorista. Puede ser null (opcional).
 * Mismas reglas que validatePrice pero acepta null/undefined.
 */
export function validateMajorPrice(value: any): string | null {
  // Si es null, undefined o string vacío, devolver null
  if (value === undefined || value === null || value === '') {
    return null
  }

  // Mismas reglas que validatePrice
  const price = Number(value)

  if (isNaN(price) || price < 0) {
    throw Errors.validation('El precio mayorista debe ser un número positivo', {
      field: 'majorPrice',
      expected: 'positive number or null',
      received: value
    })
  }

  if (price > 99999999.99) {
    throw Errors.validation('El precio mayorista excede el máximo permitido', {
      field: 'majorPrice',
      max: 99999999.99,
      received: price
    })
  }

  return price.toFixed(2)
}
export function validatePrice(value: any): string {
  const price = Number(value)
  
  if (isNaN(price) || price < 0) {
    throw Errors.validation('El precio debe ser un número positivo', {
      field: 'price',
      expected: 'positive number',
      received: value
    })
  }
  
  if (price > 99999999.99) {
    throw Errors.validation('El precio excede el máximo permitido', {
      field: 'price',
      max: 99999999.99,
      received: price
    })
  }
  
  // Redondear a 2 decimales
  return price.toFixed(2)
}

export function validateId(value: any, fieldName: string): number {
  const id = Number(value)
  
  if (isNaN(id) || id <= 0 || !Number.isInteger(id)) {
    throw Errors.validation(`${fieldName} debe ser un número entero positivo`, {
      field: fieldName,
      expected: 'positive integer',
      received: value
    })
  }
  
  return id
}

export function validatePagination(query: any) {
  const pagina = Math.max(1, Number(query.pagina) || 1)
  const porPagina = Math.min(100, Math.max(1, Number(query.porPagina) || 20))
  
  return { pagina, porPagina }
}