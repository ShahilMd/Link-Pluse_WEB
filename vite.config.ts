import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'AUTH_PORT')
  const port = Number(process.env.AUTH_PORT ?? env.AUTH_PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('AUTH_PORT must be a valid port.')
  const identityProxy = { target: `http://127.0.0.1:${port}`, changeOrigin: true }
  return {
    plugins: [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5173, strictPort: true, proxy: { '/api/auth': identityProxy, '/api/account': identityProxy } },
  }
})
