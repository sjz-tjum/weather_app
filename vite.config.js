import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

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
        // 在代理请求中添加认证头，避免前端 CORS 预检
        headers: {
          'X-QW-Api-Key': 'e10a1928afeb44519222e137466b2998'
        }
      }
    }
  }
})