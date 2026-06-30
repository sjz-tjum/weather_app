<template>
  <div class="detail">
    <!-- 返回首页 -->
    <n-button quaternary size="small" class="back-button" @click="router.push('/')">
      ← 返回城市列表
    </n-button>

    <!-- 加载中 -->
    <n-spin v-if="loading" size="large" style="display:block;text-align:center;padding:48px 0" />

    <!-- 错误（带类型，限流/Key 失效给不同提示） -->
    <n-result
      v-else-if="error"
      :status="errorStatus"
      :title="errorTitle"
      :description="error"
      style="margin: 24px 0"
    >
      <template #footer>
        <n-button @click="loadAll">重试</n-button>
      </template>
    </n-result>

    <template v-else>
      <!-- 实时大卡：温度 + 全部指标 -->
      <section v-if="now" class="current-weather">
        <div class="location-info">
          <h2>📍 {{ cityName }}</h2>
          <p class="weather-text">{{ now.text }}</p>
          <MetricGrid :items="metrics" />
        </div>
        <div class="temperature-display">
          <img :src="getWeatherIcon(now.icon)" :alt="now.text" class="weather-icon" />
          <p class="temperature">{{ now.temp }}°C</p>
          <p v-if="daily.length">🌡️ {{ daily[0].tempMin }}°C / {{ daily[0].tempMax }}°C</p>
          <p>⏰ 更新于 {{ formatTime(now.obsTime) }}</p>
        </div>
      </section>

      <!-- 空气质量 -->
      <section v-if="air" class="air-container">
        <h3>🌫️ 空气质量</h3>
        <div class="air-content">
          <div class="air-aqi" :style="{ background: airColor(air.category) }">
            <span class="air-value">{{ air.aqi }}</span>
            <span class="air-category">{{ air.category }}</span>
          </div>
          <div class="air-pollutants">
            <span>PM2.5 {{ air.pm2p5 }}</span>
            <span>PM10 {{ air.pm10 }}</span>
            <span>NO₂ {{ air.no2 }}</span>
            <span>SO₂ {{ air.so2 }}</span>
            <span>O₃ {{ air.o3 }}</span>
            <span>CO {{ air.co }}</span>
          </div>
        </div>
      </section>

      <!-- 温度趋势图 -->
      <section v-if="daily.length" class="chart-container">
        <h3>📈 未来七天温度趋势</h3>
        <WeatherChart :daily="daily" :theme="themeStore.theme" />
      </section>

      <!-- 逐小时预报（横向滚动） -->
      <section v-if="hourly.length" class="hourly-container">
        <h3>🕐 逐小时预报</h3>
        <div class="hourly-scroll">
          <div v-for="h in hourly" :key="h.fxTime" class="hourly-item">
            <div class="hourly-time">{{ formatHour(h.fxTime) }}</div>
            <img :src="getWeatherIcon(h.icon)" :alt="h.text" class="hourly-icon" />
            <div class="hourly-temp">{{ h.temp }}°</div>
            <div class="hourly-pop">💧{{ h.humidity }}%</div>
          </div>
        </div>
      </section>

      <!-- 七日预报网格 -->
      <section v-if="daily.length" class="forecast-container">
        <h3>🗓️ 七日天气预报</h3>
        <div class="forecast-grid">
          <div v-for="day in daily" :key="day.fxDate" class="forecast-card">
            <div class="forecast-date">{{ formatDate(day.fxDate) }}</div>
            <img :src="getWeatherIcon(day.iconDay)" :alt="day.textDay" class="forecast-icon" />
            <div class="forecast-temp">{{ day.tempMin }}° / {{ day.tempMax }}°</div>
            <div class="forecast-text">
              <div>白天: {{ day.textDay }}</div>
              <div>夜间: {{ day.textNight }}</div>
              <div>🌧️ 降水: {{ day.precip }}%</div>
              <div>🌬️ {{ day.windDirDay }} {{ day.windScaleDay }}级</div>
              <div>☀️ 紫外线: {{ day.uvIndex }}</div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { NButton, NSpin, NResult } from 'naive-ui'
import MetricGrid, { type MetricItem } from '../components/MetricGrid.vue'
import WeatherChart from '../components/WeatherChart.vue'
import { getNow, get7d, get24h, getAir } from '../composables/useWeather'
import { useCitiesStore } from '../stores/cities'
import { useThemeStore } from '../stores/theme'
import { getWeatherIcon, formatDate, formatTime, formatHour, airColor } from '../utils/format'
import { WeatherError, describeError } from '../utils/errors'
import type { NowData, DailyData, HourlyData, AirData } from '../types/weather'

const props = defineProps<{ id: string }>()

const router = useRouter()
const themeStore = useThemeStore()
const citiesStore = useCitiesStore()

const now = ref<NowData | null>(null)
const daily = ref<DailyData[]>([])
const hourly = ref<HourlyData[]>([])
const air = ref<AirData | null>(null)
const loading = ref(true)
const error = ref('')
const errorKind = ref<WeatherError['kind'] | null>(null)

const cityName = computed(() => {
  const found = citiesStore.cities.find((c) => c.id === props.id)
  return found ? `${found.name} · ${found.adm}` : `城市 ${props.id}`
})

const errorStatus = computed<'warning' | 'error' | '404' | 'info'>(() => {
  switch (errorKind.value) {
    case 'rate_limit':
      return 'warning'
    case 'not_found':
    case 'no_data':
      return '404'
    case 'unauthorized':
    case 'forbidden':
    case 'server':
      return 'error'
    default:
      return 'info'
  }
})

const errorTitle = computed(() => {
  switch (errorKind.value) {
    case 'rate_limit':
      return '请求过于频繁'
    case 'unauthorized':
      return 'API 鉴权失败'
    case 'forbidden':
      return '套餐不支持'
    case 'not_found':
    case 'no_data':
      return '没有数据'
    case 'server':
      return '服务暂时不可用'
    case 'network':
      return '网络异常'
    default:
      return '加载失败'
  }
})

const metrics = computed<MetricItem[]>(() => {
  if (!now.value) return []
  const n = now.value
  return [
    { icon: '🌡️', label: '体感温度', value: `${n.feelsLike}°C` },
    { icon: '💧', label: '湿度', value: `${n.humidity}%` },
    { icon: '💨', label: '风速', value: `${n.windSpeed} km/h` },
    { icon: '🧭', label: '风向', value: `${n.windDir} ${n.windScale}级` },
    { icon: '🌡️', label: '气压', value: `${n.pressure} hPa` },
    { icon: '👀', label: '能见度', value: `${n.vis} km` },
    { icon: '🌧️', label: '降水量', value: `${n.precip} mm` },
    { icon: '☁️', label: '云量', value: n.cloud ? `${n.cloud}%` : '—' }
  ]
})

// async function loadAll() {
//   loading.value = true
//   error.value = ''
//   errorKind.value = null
//   try {
//     const [nowData, dailyData, hourlyData, airData] = await Promise.all([
//       getNow(props.id),
//       get7d(props.id),
//       get24h(props.id),
//       getAir(props.id).catch(() => null)
//     ])
//     now.value = nowData
//     daily.value = dailyData
//     hourly.value = hourlyData
//     air.value = airData
//     if (!nowData && dailyData.length === 0) {
//       error.value = '未获取到该城市的天气数据'
//       errorKind.value = 'no_data'
//     }
//   } catch (e) {
//     error.value = describeError(e)
//     errorKind.value = e instanceof WeatherError ? e.kind : 'unknown'
//   } finally {
//     loading.value = false
//   }
// }
async function loadAll() {
  loading.value = true
  error.value = ''
  errorKind.value = null
  try {
    now.value = await getNow(props.id)
  } catch (e) {
    console.warn('实时天气加载失败:', e)
  }
  try {
    daily.value = await get7d(props.id)
  } catch (e) {
    console.warn('7日预报加载失败:', e)
  }
  try {
    hourly.value = await get24h(props.id)
  } catch (e) {
    console.warn('逐小时预报加载失败:', e)
  }
  try {
    air.value = await getAir(props.id)
  } catch (e) {
    console.warn('空气质量加载失败:', e)
    air.value = null
  }
  if (!now.value && daily.value.length === 0) {
    error.value = '未获取到该城市的天气数据'
    errorKind.value = 'no_data'
  }
  
  loading.value = false
}
onMounted(loadAll)
</script>
