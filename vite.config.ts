import vue from "@vitejs/plugin-vue"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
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
