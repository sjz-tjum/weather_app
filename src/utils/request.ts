import axios, { AxiosError, type AxiosRequestConfig } from 'axios'
import { WeatherError } from './errors'

// 优先读取环境变量中的 API Key，回退到课程演示用的固定 Key
const API_KEY = import.meta.env.VITE_WEATHER_API_KEY || 'e10a1928afeb44519222e137466b2998'

// 是否启用「走后端代理」模式：
//   true  → baseURL = /api/weather，由 Node 服务转发并缓存
//   false → baseURL = /api-proxy   ，直接由 Vite/Vercel 静态代理
// 默认开启，本地需要先启动 npm run server
const USE_BACKEND = (import.meta.env.VITE_USE_BACKEND ?? 'true') !== 'false'

const instance = axios.create({
  baseURL: USE_BACKEND ? '/api/weather' : '/api-proxy',
  timeout: 10000
})

instance.interceptors.request.use((config) => {
  // 走后端时无需在前端附 Key；走静态代理时由 Vite 的 proxy headers 注入，这里再兜底一次
  if (!USE_BACKEND) {
    config.headers['X-QW-Api-Key'] = API_KEY
  }
  return config
})

// 把 axios/和风错误归一化为 WeatherError
instance.interceptors.response.use(
  (response) => {
    const data = response.data
    // 和风约定：业务 code 字符串。"200" 表示成功；其他都视作业务错误
    if (data && typeof data === 'object' && 'code' in data) {
      const code = String((data as { code: string }).code)
      if (code !== '200') {
        throw mapQWeatherCode(code)
      }
    }
    return data
  },
  (error: AxiosError<{ code?: string; message?: string }>) => {
    if (error.response) {
      const { status, data } = error.response
      // 后端透传了和风原始 code，则优先用业务码
      if (data && data.code) {
        return Promise.reject(mapQWeatherCode(String(data.code), status))
      }
      return Promise.reject(mapHttpStatus(status))
    }
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new WeatherError('network', '请求超时，请检查网络'))
    }
    return Promise.reject(new WeatherError('network', '网络错误，无法连接到服务'))
  }
)

function mapHttpStatus(status: number): WeatherError {
  if (status === 401) return new WeatherError('unauthorized', 'API Key 无效或已过期', { status })
  if (status === 403) return new WeatherError('forbidden', '当前套餐不支持该接口', { status })
  if (status === 404) return new WeatherError('not_found', '未找到对应资源', { status })
  if (status === 429) return new WeatherError('rate_limit', '请求过于频繁，已触发限流，请稍候重试', { status })
  if (status >= 500) return new WeatherError('server', '服务暂时不可用，请稍后再试', { status })
  return new WeatherError('unknown', `请求失败 (HTTP ${status})`, { status })
}

function mapQWeatherCode(code: string, status?: number): WeatherError {
  switch (code) {
    case '204':
      return new WeatherError('no_data', '该地区暂无数据', { status, qwCode: code })
    case '400':
      return new WeatherError('unknown', '请求参数不正确', { status, qwCode: code })
    case '401':
      return new WeatherError('unauthorized', 'API Key 认证失败', { status, qwCode: code })
    case '402':
      return new WeatherError('unauthorized', 'API 调用额度已耗尽或欠费', { status, qwCode: code })
    case '403':
      return new WeatherError('forbidden', '无访问权限或套餐不支持', { status, qwCode: code })
    case '404':
      return new WeatherError('not_found', '查询的地区或数据不存在', { status, qwCode: code })
    case '429':
      return new WeatherError('rate_limit', '调用过于频繁，已触发限流', { status, qwCode: code })
    case '500':
      return new WeatherError('server', '上游服务异常', { status, qwCode: code })
    default:
      return new WeatherError('unknown', `请求失败 (code ${code})`, { status, qwCode: code })
  }
}

export function get<T>(url: string, params?: Record<string, unknown>, config?: AxiosRequestConfig): Promise<T> {
  return instance.get(url, { params, ...config }) as unknown as Promise<T>
}

export default instance
