import axios, { type AxiosRequestConfig } from 'axios'

// 优先读取环境变量中的 API Key，回退到课程演示用的固定 Key
const API_KEY = import.meta.env.VITE_WEATHER_API_KEY || 'e10a1928afeb44519222e137466b2998'

// 创建 axios 实例：开发环境通过 /api-proxy 代理到和风天气
const instance = axios.create({
  baseURL: '/api-proxy',
  timeout: 10000
})

// 请求拦截器：统一附加 API Key
instance.interceptors.request.use((config) => {
  config.headers['X-QW-Api-Key'] = API_KEY
  console.log('请求URL:', config.baseURL + (config.url ?? ''))
  return config
})

// 响应拦截器：直接返回响应体 data，并统一打印错误
instance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('请求失败:', error.config?.url, error.response?.status, error.response?.data)
    return Promise.reject(error)
  }
)

/**
 * 带泛型的 GET 封装。
 * 由于响应拦截器已把 response.data 解包，这里直接把返回值断言为业务类型 T，
 * 方便在调用处获得完整的类型推断。
 */
export function get<T>(url: string, params?: Record<string, unknown>, config?: AxiosRequestConfig): Promise<T> {
  return instance.get(url, { params, ...config }) as unknown as Promise<T>
}

export default instance
