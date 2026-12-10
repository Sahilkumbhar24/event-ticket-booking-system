import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'

const proxy = { '/api': process.env.API_ORIGIN || 'http://127.0.0.1:3000' }
export default defineConfig({ plugins: [tailwind()], server: { proxy }, preview: { proxy } })
