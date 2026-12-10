import { PrismaClient } from '@prisma/client'
import { PrismaLibSql } from '@prisma/adapter-libsql'

export const prisma = new PrismaClient({
  adapter: new PrismaLibSql({ intMode: 'bigint', url: process.env.DATABASE_URL ?? 'file:./dev.db' }),
})
