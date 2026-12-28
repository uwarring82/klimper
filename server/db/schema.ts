import type { Cover } from '../../app/shelf'
import { integer, primaryKey, sqliteTable, text, index } from 'drizzle-orm/sqlite-core'

export const stories = sqliteTable('stories', {
  owner: text('owner').notNull(),
  id: text('id').notNull(),
  body: text('body').notNull(),
  ink: text('ink'),
  title: text('title').notNull().default(''),
  cover: text('cover', {mode:'json'}).$type<Cover>(),
  rev: integer('rev').notNull(),
  updated: integer('updated').notNull(),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
}, t => [
  primaryKey({columns: [t.owner,t.id]}),
  index('shelf').on(t.owner,t.updated)
])
