module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  globalSetup: '<rootDir>/tests/migrate.cjs',
  setupFiles: ['<rootDir>/tests/environment.cjs'],
}
