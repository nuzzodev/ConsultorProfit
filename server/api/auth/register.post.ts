import bcrypt from 'bcrypt'
import { createError, setResponseHeader } from 'h3'
import { localDb } from '../../utils/localDb'
import { users, roles } from '../../database/schemaLocal'
import { eq } from 'drizzle-orm'
import { Errors, AppError, isDbUnavailable } from '../../utils/errors'
import { validateString } from '../../utils/validation'
import { ROLES } from '../../../shared/types/role'

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    
    // Validar campos requeridos
    const name = validateString(body.name, 100, 'Nombre')
    const lastName = validateString(body.lastName, 100, 'Apellido')
    const idCard = validateString(body.idCard, 20, 'Cédula')
    const password = validateString(body.password, 100, 'Contraseña')
    
    if (!name) {
      throw Errors.validation('El nombre es requerido', {
        field: 'name',
        received: body.name
      })
    }
    
    if (!lastName) {
      throw Errors.validation('El apellido es requerido', {
        field: 'lastName',
        received: body.lastName
      })
    }
    
    if (!idCard) {
      throw Errors.validation('La cédula es requerida', {
        field: 'idCard',
        received: body.idCard
      })
    }
    
    if (!password) {
      throw Errors.validation('La contraseña es requerida', {
        field: 'password',
        received: body.password
      })
    }
    
    // Validar formato de cédula (V- o E-)
    if (!/^[VE]-\d{7,8}$/.test(idCard)) {
      throw Errors.validation('Formato de cédula inválido', {
        field: 'idCard',
        expected: 'V-12345678 o E-12345678',
        received: idCard
      })
    }
    
    // Validar longitud de contraseña
    if (password.length < 6) {
      throw Errors.validation('La contraseña debe tener mínimo 6 caracteres', {
        field: 'password',
        minLength: 6,
        actualLength: password.length
      })
    }
    
    // Validar que no exista la cédula
    const [existingUser] = await localDb
      .select()
      .from(users)
      .where(eq(users.idCard, idCard))
    
    if (existingUser) {
      throw Errors.conflict('Ya existe un usuario con esa cédula')
    }
    
    // Resolver el rol por NOMBRE (nunca por ID hardcodeado)
    const [consultorRole] = await localDb
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, ROLES.CONSULTOR))
      .limit(1)

    if (!consultorRole) {
      throw Errors.internal(`El rol "${ROLES.CONSULTOR}" no está configurado`)
    }

    // Hashear contraseña
    const hashedPassword = await bcrypt.hash(password, 10)
    
    // Crear usuario con rol "consultor" por defecto
    const [newUser] = await localDb
      .insert(users)
      .values({
        name,
        lastName,
        idCard,
        password: hashedPassword,
        roleId: consultorRole.id,
        isActive: false
      })
      .returning()
    
    return {
      success: true,
      message: 'Usuario registrado correctamente',
      user: {
        id: newUser.id,
        name: newUser.name,
        lastName: newUser.lastName,
        idCard: newUser.idCard
      }
    }
    
  } catch (error: any) {
    // Violación de unicidad (23505): dos registros simultáneos con la misma
    // cédula pueden pasar el SELECT previo. Es un conflicto, no un 500.
    const isDuplicate = error?.code === '23505'
    const statusCode = error?.statusCode

    // 4xx son parte del flujo normal: no ensuciar el log.
    if (!isDuplicate && (!statusCode || statusCode >= 500)) {
      console.error('Error al registrar usuario:', error)
    }

    // PostgreSQL caído o pool agotado: es transitorio, no un 500 opaco.
    if (isDbUnavailable(error)) {
      setResponseHeader(event, 'Retry-After', '5')
      throw createError({
        statusCode: 503,
        statusMessage: 'Servicio temporalmente no disponible',
        data: {
          code: 'DB_UNAVAILABLE',
          message: 'No pudimos conectar con la base de datos. Reintentá en unos segundos.'
        }
      })
    }

    if (isDuplicate) {
      throw createError({
        statusCode: 409,
        statusMessage: 'Ya existe un usuario con esa cédula',
        data: {
          code: 'CONFLICT',
          message: 'Ya existe un usuario con esa cédula'
        }
      })
    }

    // Normalizar AppError a H3Error para que Nitro no lo sanitice en producción.
    if (error instanceof AppError) {
      throw createError({
        statusCode: error.statusCode,
        statusMessage: error.message,
        data: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      })
    }

    // Si es error de Nuxt/H3 (createError)
    if (error?.statusCode) {
      throw error
    }

    // Error genérico
    throw Errors.internal('Error al registrar usuario')
  }
})
