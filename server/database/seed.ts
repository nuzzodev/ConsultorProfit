// server/database/seed.ts
//
// Seeder idempotente para una instalación nueva:
//   1. Crea los roles del sistema (si faltan).
//   2. Crea/actualiza el usuario administrador inicial.
//
// Uso:
//   npm run db:seed
//
// Variables opcionales:
//   SEED_ADMIN_ID_CARD   (por defecto V-00000001)
//   SEED_ADMIN_PASSWORD  (si se omite y el usuario no existe, se genera una)
//   SEED_ADMIN_NAME      (por defecto Administrador)
//   SEED_ADMIN_LAST_NAME (por defecto Sistema)

import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import bcrypt from 'bcrypt'
import { config } from 'dotenv'

config({ path: resolve(process.cwd(), '.env'), quiet: true })

const ID_CARD_PATTERN = /^[VE]-\d{7,8}$/

function envOrDefault(value: string | undefined, fallback: string): string {
  return (value ?? fallback).trim()
}

async function runSeed() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL no está configurada. Copiá .env.example a .env y definí la conexión a PostgreSQL.'
    )
  }

  const [{ localDb, closeLocalDb }, { roles, users }, { eq }, { ROLES, ROLE_NAMES }] =
    await Promise.all([
      import('../utils/localDb'),
      import('./schemaLocal'),
      import('drizzle-orm'),
      import('../../shared/types/role')
    ])

  try {
    // 1. Roles del sistema (idempotente gracias al unique de roles.name)
    const insertedRoles = await localDb
      .insert(roles)
      .values(ROLE_NAMES.map((name) => ({ name })))
      .onConflictDoNothing({ target: roles.name })
      .returning({ name: roles.name })

    const createdNames = insertedRoles.map((role) => role.name).join(', ')
    console.log(
      createdNames
        ? `[seed] Roles creados: ${createdNames}`
        : '[seed] Roles: ya existían todos'
    )

    const [adminRole] = await localDb
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, ROLES.ADMIN))
      .limit(1)

    if (!adminRole) {
      throw new Error(`No se pudo resolver el rol "${ROLES.ADMIN}"`)
    }

    // 2. Usuario administrador inicial
    const idCard = envOrDefault(process.env.SEED_ADMIN_ID_CARD, 'V-00000001')
    const name = envOrDefault(process.env.SEED_ADMIN_NAME, 'Administrador')
    const lastName = envOrDefault(process.env.SEED_ADMIN_LAST_NAME, 'Sistema')
    const providedPassword = process.env.SEED_ADMIN_PASSWORD || undefined

    if (!ID_CARD_PATTERN.test(idCard)) {
      throw new Error(
        `SEED_ADMIN_ID_CARD inválida ("${idCard}"). Debe tener el formato V-12345678 o E-12345678.`
      )
    }
    if (!name || !lastName) {
      throw new Error('SEED_ADMIN_NAME y SEED_ADMIN_LAST_NAME no pueden estar vacíos.')
    }
    if (name.length > 100 || lastName.length > 100) {
      throw new Error('SEED_ADMIN_NAME y SEED_ADMIN_LAST_NAME admiten hasta 100 caracteres.')
    }
    if (providedPassword && providedPassword.length < 6) {
      throw new Error('SEED_ADMIN_PASSWORD debe tener al menos 6 caracteres.')
    }

    const [existingUser] = await localDb
      .select({
        id: users.id,
        roleId: users.roleId,
        isActive: users.isActive
      })
      .from(users)
      .where(eq(users.idCard, idCard))
      .limit(1)

    if (existingUser) {
      const updates: {
        roleId: number
        isActive: boolean
        updatedAt: Date
        password?: string
      } = {
        roleId: adminRole.id,
        isActive: true,
        updatedAt: new Date()
      }

      if (providedPassword) {
        updates.password = await bcrypt.hash(providedPassword, 10)
      }

      const changed =
        existingUser.roleId !== adminRole.id ||
        !existingUser.isActive ||
        Boolean(providedPassword)

      if (changed) {
        await localDb
          .update(users)
          .set(updates)
          .where(eq(users.id, existingUser.id))
      }

      console.log(
        changed
          ? `[seed] Administrador existente actualizado: ${idCard} (rol admin, activo${
              providedPassword ? ', contraseña actualizada' : ', contraseña sin cambios'
            })`
          : `[seed] Administrador ya existente y sin cambios: ${idCard}`
      )
      return
    }

    const password = providedPassword || randomBytes(12).toString('base64url')
    const passwordHash = await bcrypt.hash(password, 10)

    await localDb.insert(users).values({
      name,
      lastName,
      idCard,
      password: passwordHash,
      roleId: adminRole.id,
      isActive: true
    })

    console.log(`[seed] Administrador creado: ${idCard}`)
    if (providedPassword) {
      console.log('[seed] Contraseña tomada de SEED_ADMIN_PASSWORD.')
    } else {
      console.log(`[seed] Contraseña generada (se muestra una sola vez): ${password}`)
    }
  } finally {
    await closeLocalDb()
  }
}

try {
  await runSeed()
  console.log('[seed] Listo.')
} catch (error: any) {
  // Drizzle envuelve el error de PostgreSQL en `cause`.
  const cause = error?.cause
  const code = error?.code ?? cause?.code

  if (code === '42P01') {
    console.error(
      '[seed] Las tablas no existen todavía. Ejecutá primero las migraciones: npx drizzle-kit migrate'
    )
  } else {
    const message = cause?.message ?? error?.message ?? String(error)
    console.error('[seed] Error:', message)
  }
  process.exitCode = 1
}
