import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vite 配置：开发环境通过 /api-proxy 代理到和风天气，避免跨域
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api-proxy': {
        target: 'https://nb6heyw5ag.re.qweatherapi.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-proxy/, ''),
        // 开发代理统一带上 API Key
        headers: {
          'X-QW-Api-Key': 'e10a1928afeb44519222e137466b2998'
        }
      }
    }
  }
})
