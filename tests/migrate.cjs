const { execFileSync } = require('node:child_process')
const path = require('node:path')

module.exports = () => {
  require('./environment.cjs')
  execFileSync(process.execPath, ['scripts/migrate.cjs'], {
    cwd: path.resolve(__dirname, '..'),
    env: process.env,
    stdio: 'inherit',
  })
}
