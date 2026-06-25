import { get } from '../utils/request'
import type {
  GeoLookupResp,
  GeoLocation,
  NowResp,
  NowData,
  DailyResp,
  DailyData,
  HourlyResp,
  HourlyData,
  AirResp,
  AirData
} from '../types/weather'

// ============================================================
// 天气数据请求封装
// 所有方法都返回带类型的 Promise，调用处可直接获得字段提示
// ============================================================

/** 城市搜索：根据关键词返回匹配的城市列表 */
export async function lookupCity(query: string): Promise<GeoLocation[]> {
  const res = await get<GeoLookupResp>('/geo/v2/city/lookup', { location: query })
  return res.location ?? []
}

/** 实时天气 */
export async function getNow(locationId: string): Promise<NowData | null> {
  const res = await get<NowResp>('/v7/weather/now', { location: locationId })
  return res.now ?? null
}

/** 七日预报 */
export async function get7d(locationId: string): Promise<DailyData[]> {
  const res = await get<DailyResp>('/v7/weather/7d', { location: locationId })
  return res.daily ?? []
}

/** 逐小时（24 小时）预报 */
export async function get24h(locationId: string): Promise<HourlyData[]> {
  const res = await get<HourlyResp>('/v7/weather/24h', { location: locationId })
  return res.hourly ?? []
}

/** 实时空气质量 */
export async function getAir(locationId: string): Promise<AirData | null> {
  const res = await get<AirResp>('/v7/air/now', { location: locationId })
  return res.now ?? null
}
