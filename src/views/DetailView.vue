<template>
  <div class="detail">
    <!-- 返回首页 -->
    <button class="back-button" @click="router.push('/')">← 返回城市列表</button>

    <!-- 加载中 -->
    <div v-if="loading" class="status-message loading">⏳ 正在获取天气数据…</div>

    <!-- 错误 -->
    <div v-else-if="error" class="status-message error">❌ {{ error }}</div>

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
        <WeatherChart :daily="daily" :theme="theme" />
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
import MetricGrid, { type MetricItem } from '../components/MetricGrid.vue'
import WeatherChart from '../components/WeatherChart.vue'
import { getNow, get7d, get24h, getAir } from '../composables/useWeather'
import { useCities } from '../composables/useCities'
import { useTheme } from '../composables/useTheme'
import { getWeatherIcon, formatDate, formatTime, formatHour, airColor } from '../utils/format'
import type { NowData, DailyData, HourlyData, AirData } from '../types/weather'

// 通过路由 props 接收城市 id
const props = defineProps<{ id: string }>()

const router = useRouter()
const { theme } = useTheme()
const { cities } = useCities()

const now = ref<NowData | null>(null)
const daily = ref<DailyData[]>([])
const hourly = ref<HourlyData[]>([])
const air = ref<AirData | null>(null)
const loading = ref(true)
const error = ref('')

// 城市名优先从「我的城市」列表中取，找不到时显示 ID
const cityName = computed(() => {
  const found = cities.value.find((c) => c.id === props.id)
  return found ? `${found.name} · ${found.adm}` : `城市 ${props.id}`
})

// 把实时数据组装成指标网格需要的结构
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

// 进入页面后并行请求各类天气数据
onMounted(async () => {
  try {
    const [nowData, dailyData, hourlyData, airData] = await Promise.all([
      getNow(props.id),
      get7d(props.id),
      get24h(props.id),
      getAir(props.id).catch(() => null) // 空气质量接口失败不影响主流程
    ])
    now.value = nowData
    daily.value = dailyData
    hourly.value = hourlyData
    air.value = airData
    if (!nowData && dailyData.length === 0) {
      error.value = '未获取到该城市的天气数据'
    }
  } catch (e: any) {
    console.error('详情数据获取失败:', e)
    error.value = e?.message || '获取天气数据失败，请检查网络或 API 配置'
  } finally {
    loading.value = false
  }
})
</script>
