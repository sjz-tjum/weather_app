// ============================================================
// 和风天气（QWeather）接口响应类型定义 + 应用内数据模型
// 文档：https://dev.qweather.com/docs/api/
// ============================================================

/** GeoAPI 城市搜索：单条城市信息 */
export interface GeoLocation {
  /** 城市/地区 ID，后续天气接口都用它 */
  id: string
  /** 地区名称，如「上海」 */
  name: string
  /** 一级行政区，如「上海市」 */
  adm1: string
  /** 二级行政区，如「上海」 */
  adm2: string
  /** 所属国家 */
  country: string
  /** 纬度 */
  lat: string
  /** 经度 */
  lon: string
}

/** GeoAPI 城市搜索响应 */
export interface GeoLookupResp {
  code: string
  location?: GeoLocation[]
}

/** 实时天气数据体 */
export interface NowData {
  /** 观测时间 */
  obsTime: string
  /** 温度，摄氏度 */
  temp: string
  /** 体感温度 */
  feelsLike: string
  /** 天气状况图标代码 */
  icon: string
  /** 天气状况文字描述 */
  text: string
  /** 风向 360 角度 */
  wind360: string
  /** 风向，如「东南风」 */
  windDir: string
  /** 风力等级 */
  windScale: string
  /** 风速 km/h */
  windSpeed: string
  /** 相对湿度 % */
  humidity: string
  /** 当前小时累计降水量 mm */
  precip: string
  /** 大气压强 hPa */
  pressure: string
  /** 能见度 km */
  vis: string
  /** 云量 % */
  cloud?: string
  /** 露点温度 */
  dew?: string
}

/** 实时天气响应 */
export interface NowResp {
  code: string
  updateTime?: string
  now?: NowData
}

/** 单日预报数据体 */
export interface DailyData {
  /** 预报日期 YYYY-MM-DD */
  fxDate: string
  /** 最高温度 */
  tempMax: string
  /** 最低温度 */
  tempMin: string
  /** 白天天气图标 */
  iconDay: string
  /** 白天天气文字 */
  textDay: string
  /** 夜间天气图标 */
  iconNight: string
  /** 夜间天气文字 */
  textNight: string
  /** 降水概率 % */
  precip: string
  /** 相对湿度 % */
  humidity: string
  /** 风力等级（白天） */
  windScaleDay: string
  /** 风向（白天） */
  windDirDay: string
  /** 紫外线指数 */
  uvIndex: string
  /** 日出时间 */
  sunrise?: string
  /** 日落时间 */
  sunset?: string
}

/** 多日预报响应 */
export interface DailyResp {
  code: string
  daily?: DailyData[]
}

/** 逐小时预报数据体 */
export interface HourlyData {
  /** 预报时间 */
  fxTime: string
  /** 温度 */
  temp: string
  /** 天气图标 */
  icon: string
  /** 天气文字 */
  text: string
  /** 降水概率 % */
  pop?: string
  /** 风速 */
  windSpeed: string
  /** 湿度 % */
  humidity: string
}

/** 逐小时预报响应 */
export interface HourlyResp {
  code: string
  hourly?: HourlyData[]
}

/** 空气质量实时数据体 */
export interface AirData {
  /** 空气质量指数 */
  aqi: string
  /** 空气质量类别，如「优」 */
  category: string
  /** 首要污染物 */
  primary?: string
  /** PM2.5 */
  pm2p5: string
  /** PM10 */
  pm10: string
  /** 二氧化氮 */
  no2: string
  /** 二氧化硫 */
  so2: string
  /** 一氧化碳 */
  co: string
  /** 臭氧 */
  o3: string
}

/** 空气质量响应 */
export interface AirResp {
  code: string
  now?: AirData
}

// ------------------------------------------------------------
// 应用内数据模型
// ------------------------------------------------------------

/** 「我的城市」列表中保存的城市（持久化到 localStorage） */
export interface SavedCity {
  /** 城市 ID */
  id: string
  /** 城市名称 */
  name: string
  /** 行政区描述，如「上海市」 */
  adm: string
  /** 国家 */
  country: string
}
