import vue from "@vitejs/plugin-vue"
import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    proxy: {
      "/back": {
        target: "http://localhost:8081",
        changeOrigin: true,
        ws: true,
      },
    },
  },
  plugins: [vue()],
})
