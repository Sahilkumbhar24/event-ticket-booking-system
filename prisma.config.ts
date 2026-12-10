import { defineConfig } from 'prisma/config'
import { resolve } from 'node:path'

const url = process.env.DATABASE_URL ?? 'file:./dev.db'

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: url.startsWith('file:./') ? 'file:' + resolve(url.slice(5)).replaceAll('\\', '/') : url },
})
