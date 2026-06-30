// ============================================================
// 业务异常：统一错误码，UI 可据此分类提示
// ============================================================
export type WeatherErrorKind =
  | 'rate_limit'      // 限流 (HTTP 429 / 和风 429)
  | 'unauthorized'    // Key 失效 / 不存在 (HTTP 401, 和风 401/402)
  | 'forbidden'       // 无权限 / 套餐不支持 (和风 403)
  | 'not_found'       // 资源不存在 (HTTP 404)
  | 'no_data'         // 和风 204：查询成功但无数据
  | 'network'         // 网络错误 / 超时
  | 'server'          // 5xx
  | 'unknown'

export class WeatherError extends Error {
  kind: WeatherErrorKind
  status?: number
  qwCode?: string
  constructor(kind: WeatherErrorKind, message: string, opts: { status?: number; qwCode?: string } = {}) {
    super(message)
    this.name = 'WeatherError'
    this.kind = kind
    this.status = opts.status
    this.qwCode = opts.qwCode
  }
}

/** 给用户看的中文文案 */
export function describeError(e: unknown): string {
  if (e instanceof WeatherError) return e.message
  if (e instanceof Error) return e.message || '未知错误'
  return '未知错误'
}
