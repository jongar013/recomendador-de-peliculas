// Configuración de Vite: la web en React y el servidor de Cloudflare arrancan juntos con `npm run dev`.
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cloudflare } from '@cloudflare/vite-plugin'

export default defineConfig({
  plugins: [react(), cloudflare()],
  test: { include: ['tests/**/*.test.ts'] },
})
