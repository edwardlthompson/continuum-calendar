import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
// Single source of truth for the app version shown in the UI: package.json.
const appVersion: string = JSON.parse(readFileSync(path.resolve(rootDir, 'package.json'), 'utf8')).version

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  server: {
    port: 5173,
    strictPort: true,
    watch: {
      // Cargo writes locked .exe files under target/; watching them crashes Vite on Windows.
      ignored: ['**/src-tauri/target/**'],
    },
  },
  envPrefix: ['VITE_', 'TAURI_'],
  resolve: {
    alias: {
      '@continuum/shared': path.resolve(rootDir, '../../packages/shared/src'),
    },
  },
})
