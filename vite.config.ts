import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "AUTH_PORT");
  const port = Number(process.env.AUTH_PORT ?? env.AUTH_PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("AUTH_PORT must be a valid port.");
  }
  const identityProxy = { target: `http://127.0.0.1:${port}`, changeOrigin: true };
  // Only valid bio-handle paths may reach the SSR service. Vite also uses /@
  // for its own modules (notably /@react-refresh, /@vite/client and /@fs/*).
  const proxy = {
    "/api/auth": identityProxy,
    "/api/account": identityProxy,
    "/api/resource": identityProxy,
    "/api/public": identityProxy,
    "^/(?:@|u/)[a-zA-Z0-9_.]{3,30}(?:/)?(?:\\?.*)?$": identityProxy,
  };
  return {
    plugins: [
      react(),
      {
        name: "linkpulse-dependency-optimizer",
        apply: "serve",
        config(config) {
          // The in-process tests load modules without a browser. Starting their
          // client optimizer can invalidate dependency URLs in an open dev tab.
          if (config.server?.middlewareMode && config.appType === "custom") {
            return { cacheDir: `${config.cacheDir ?? "node_modules/.vite"}-tests` };
          }

          return { optimizeDeps: { include: ["class-variance-authority"] } };
        },
      },
    ],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5173, strictPort: true, proxy },
    preview: { proxy },
  };
});
