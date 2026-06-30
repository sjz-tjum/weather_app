import { get } from '../utils/request'
import { WeatherError } from '../utils/errors'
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



/** 城市搜索：根据关键词返回匹配的城市列表（"未找到"统一返回空数组） */
export async function lookupCity(query: string): Promise<GeoLocation[]> {
  try {
    const res = await get<GeoLookupResp>('/geo/v2/city/lookup', { location: query })
    return res.location ?? []
  } catch (e) {
    // 和风搜不到时会抛 404/204，前端把它当成"空结果"而不是错误
    if (e instanceof WeatherError && (e.kind === 'not_found' || e.kind === 'no_data')) {
      return []
    }
    throw e
  }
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
