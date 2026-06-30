import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vite 配置：
//   /api        → 自建 Node 服务（http://localhost:3001），提供城市 CRUD + 天气代理缓存
//   /api-proxy  → 直连和风天气（仅在 VITE_USE_BACKEND=false 时作为兜底）
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/api-proxy': {
        target: 'https://nb6heyw5ag.re.qweatherapi.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-proxy/, ''),
        headers: {
          'X-QW-Api-Key': 'e10a1928afeb44519222e137466b2998'
        }
      }
    }
  }
})
