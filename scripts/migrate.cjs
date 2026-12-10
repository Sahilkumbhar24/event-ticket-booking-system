const { execFileSync } = require('node:child_process')
const { openSync, closeSync } = require('node:fs')
const path = require('node:path')

const url = process.env.DATABASE_URL ?? 'file:./dev.db'
if (url.startsWith('file:./')) closeSync(openSync(path.resolve(url.slice(5)), 'a'))
const prismaPackage = require.resolve('prisma/package.json')
const cli = path.resolve(path.dirname(prismaPackage), require(prismaPackage).bin.prisma)
execFileSync(process.execPath, [cli, 'migrate', 'deploy'], { stdio: 'inherit' })
