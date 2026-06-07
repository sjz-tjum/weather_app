import axios from 'axios'


const request = axios.create({
  baseURL: '/api-proxy',
  timeout: 10000
})


request.interceptors.request.use(config => {
  console.log('请求URL:', config.baseURL + config.url)
  return config
})

request.interceptors.response.use(
  response => response.data,
  error => {
    console.error('请求失败:', error.config?.url, error.response?.status, error.response?.data)
    return Promise.reject(error)
  }
)

export default request