import { pgTable, text, integer, serial, varchar, timestamp, numeric, index, boolean } from 'drizzle-orm/pg-core'

// Tabla de Roles
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique()
})

// Tabla de Usuarios
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  idCard: varchar('id_card', { length: 20 }).notNull().unique(),
  password: text('password').notNull(),
  roleId: integer('role_id').references(() => roles.id),
  isActive: boolean('is_active').default(true).notNull(),
  imgUrl: varchar('img_url', { length: 255 }),
  fontSize: varchar('font_size', { length: 16 }).default('base').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
}, (table) => {
  return {
    isActiveIdx: index('users_is_active_idx').on(table.isActive)
  }
})

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  associationId: varchar('association_id', { length: 50 }).notNull().unique(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  majorPrice: numeric('major_price', { precision: 10, scale: 2 }),
  // ✅ NUEVO: costo local (antes venía de Profit)
  cost: numeric('cost', { precision: 10, scale: 2 }),
  imgUrl: varchar('img_url', { length: 255 }),
  lastModBy: integer('last_mod_by').references(() => users.id),
  lastModAt: timestamp('last_mod_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),

  isOrphan: boolean('is_orphan').default(false).notNull(),
  lastVerifiedAt: timestamp('last_verified_at'),
  orphanDetectedAt: timestamp('orphan_detected_at')
}, (table) => {
  return {
    associationIdx: index('articles_association_idx').on(table.associationId),
    lastModByIdx: index('articles_last_mod_idx').on(table.lastModBy),
    isOrphanIdx: index('articles_is_orphan_idx').on(table.isOrphan)
  }
})

// Tabla de Auditoría (Audit Logs)
export const audit = pgTable('audit', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  method: varchar('method', { length: 10 }).notNull(),
  path: varchar('path', { length: 255 }).notNull(),
  ip: varchar('ip', { length: 45 }).notNull(),
  originType: varchar('origin_type', { length: 20 }).notNull(),
  statusCode: integer('status_code'),
  createdAt: timestamp('created_at').defaultNow().notNull()
}, (table) => {
  return {
    userIdx: index('audit_user_idx').on(table.userId),
    createdAtIdx: index('audit_created_at_idx').on(table.createdAt),
    methodIdx: index('audit_method_idx').on(table.method)
  }
})

// Tabla de Sesiones
export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  tokenHash: varchar('token_hash', { length: 64 })
    .notNull()
    .unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastUsedAt: timestamp('last_used_at').defaultNow().notNull(),
  ip: varchar('ip', { length: 45 }),
  userAgent: text('user_agent'),
}, (table) => {
  return {
    userIdIdx: index('sessions_user_idx').on(table.userId),
    tokenHashIdx: index('sessions_token_idx').on(table.tokenHash),
    expiresAtIdx: index('sessions_expires_idx').on(table.expiresAt),
    lastUsedIdx: index('sessions_last_used_idx').on(table.lastUsedAt)
  }
})