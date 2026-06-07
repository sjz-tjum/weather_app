<template>
  <div :class="theme" class="app">
    <div class="container">
      <!-- 头部 -->
      <header>
        <h1>🌤️ 智能天气查询</h1>
        <button @click="toggleTheme" class="theme-toggle">
          {{ theme === 'dark' ? '☀️ 切换浅色模式' : '🌙 切换深色模式' }}
        </button>
      </header>

      <!-- 搜索框 -->
      <div class="search-container">
        <input
          v-model="cityInput"
          @keyup.enter="searchWeather"
          placeholder="请输入城市名称，例如：北京、上海、广州"
          class="search-input"
        />
        <button @click="searchWeather" :disabled="loading" class="search-button">
          {{ loading ? '查询中...' : '查询天气' }}
        </button>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="status-message loading">
        ⏳ 正在获取天气数据...
      </div>

      <!-- 错误提示 -->
      <div v-if="error" class="status-message error">
        ❌ {{ error }}
      </div>

      <!-- 天气信息展示 -->
      <div v-if="currentWeather && !loading" class="weather-content">
        <!-- 当前天气 -->
        <section class="current-weather">
          <div class="location-info">
            <h2>📍 {{ currentWeather.city }}, {{ currentWeather.adminArea }}, {{ currentWeather.country }}</h2>
            <p class="weather-text">{{ currentWeather.text }}</p>
            <div class="weather-details">
              <div class="detail-item">
                <span class="detail-label">🌡️ 体感温度</span>
                <span class="detail-value">{{ currentWeather.feelsLike }}°C</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">💨 风速</span>
                <span class="detail-value">{{ currentWeather.windSpeed }} km/h</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">💧 湿度</span>
                <span class="detail-value">{{ currentWeather.humidity }}%</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">👀 能见度</span>
                <span class="detail-value">{{ currentWeather.vis }} km</span>
              </div>
            </div>
          </div>
          <div class="temperature-display">
            <img 
              :src="getWeatherIcon(currentWeather.icon)" 
              :alt="currentWeather.text"
              class="weather-icon"
            />
            <p class="temperature">{{ currentWeather.temp }}°C</p>
            <p>🌡️ {{ currentWeather.tempMin }}°C / {{ currentWeather.tempMax }}°C</p>
            <p>⏰ 更新于: {{ currentWeather.obsTime }}</p>
          </div>
        </section>

        <!-- 温度图表（仅当有预报数据时显示） -->
        <section v-if="forecastData.length > 0" class="chart-container">
          <h3>📈 未来七天温度趋势</h3>
          <div ref="chartRef" class="chart"></div>
        </section>

        <!-- 天气预报（仅当有预报数据时显示） -->
        <section v-if="forecastData.length > 0" class="forecast-container">
          <h3>🗓️ 七日天气预报</h3>
          <div class="forecast-grid">
            <div v-for="day in forecastData" :key="day.fxDate" class="forecast-card">
              <div class="forecast-date">{{ formatDate(day.fxDate) }}</div>
              <img 
                :src="getWeatherIcon(day.iconDay)" 
                :alt="day.textDay"
                class="forecast-icon"
              />
              <div class="forecast-temp">{{ day.tempMin }}°C / {{ day.tempMax }}°C</div>
              <div class="forecast-text">
                <div>白天: {{ day.textDay }}</div>
                <div>夜间: {{ day.textNight }}</div>
                <div>🌧️ 降水概率: {{ day.precip }}%</div>
              </div>
            </div>
          </div>
        </section>

        <!-- 搜索历史 -->
        <section v-if="searchHistory.length > 0" class="history-container">
          <h4>🕐 搜索历史</h4>
          <div class="history-tags">
            <span
              v-for="city in searchHistory"
              :key="city"
              @click="selectFromHistory(city)"
              class="history-tag"
            >
              {{ city }}
            </span>
          </div>
        </section>
      </div>

      <!-- 无数据时的引导 -->
      <div v-if="!currentWeather && !loading && !error" class="status-message">
        <p>🔍 请输入城市名称查询天气</p>
        <p style="margin-top: 10px; font-size: 14px; color: #888;">
          支持全球城市查询，如：北京、London、New York、东京
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import request from './utils/request'

// 状态定义
const cityInput = ref('北京')
const loading = ref(false)
const error = ref('')
const currentWeather = ref(null)
const forecastData = ref([])
const chartRef = ref(null)
const theme = ref('light')
const searchHistory = ref([])
let chartInstance = null
let isFetching = false
let hasMounted = false

// 获取天气图标
const getWeatherIcon = (iconCode) => {
  return `https://cdn.heweather.com/cond_icon/${iconCode}.png`
}

// 格式化日期
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { 
    month: 'short', 
    day: 'numeric',
    weekday: 'short'
  })
}

// 主题切换
const toggleTheme = () => {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  localStorage.setItem('weatherTheme', theme.value)
  if (chartInstance) {
    chartInstance.dispose()
    chartInstance = null
    nextTick(() => {
      if (forecastData.value.length > 0) renderChart()
    })
  }
}

// 从历史记录中选择
const selectFromHistory = (city) => {
  cityInput.value = city
  searchWeather()
}

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  return date.toLocaleTimeString('zh-CN', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}


const searchWeather = async () => {
  if (!cityInput.value.trim()) {
    error.value = '请输入城市名称'
    return
  }

  if (isFetching) {
    console.log(' 已有请求进行中，跳过本次')
    return
  }

  loading.value = true
  error.value = ''
  isFetching = true

  try {
    console.log('开始搜索城市:', cityInput.value)

  
    const geoRes = await request.get('/geo/v2/city/lookup', {
      params: { location: cityInput.value }
    })

    if (!geoRes.location || geoRes.location.length === 0) {
      throw new Error(`未找到城市: ${cityInput.value}`)
    }

    const cityInfo = geoRes.location[0]
    const cityId = cityInfo.id
    console.log('城市ID:', cityId)

    let nowRes = null
    let forecastRes = null
    let nowError = null
    let forecastError = null

   
    try {
      nowRes = await request.get('/v7/weather/now', { params: { location: cityId } })
      console.log('实时天气成功:', nowRes)
    } catch (err) {
      nowError = err
      console.error('实时天气请求失败:', err)
    }

    try {
      forecastRes = await request.get('/v7/weather/7d', { params: { location: cityId } })
      console.log('预报数据成功:', forecastRes)
    } catch (err) {
      forecastError = err
      console.error('预报请求失败:', err)
    }


    if (nowError && forecastError) {
      throw new Error('获取天气数据失败，请检查网络或API配置')
    } else if (nowError) {
      error.value = '实时天气获取失败，请稍后重试'
    } else if (forecastError) {
      error.value = '天气预报获取失败，已显示当前天气'
    }


    if (nowRes && nowRes.now) {
      currentWeather.value = {
        city: cityInfo.name,
        adminArea: cityInfo.adm1 || cityInfo.adm2 || '',
        country: cityInfo.country,
        temp: nowRes.now.temp,
        feelsLike: nowRes.now.feelsLike,
        text: nowRes.now.text,
        icon: nowRes.now.icon,
        windSpeed: nowRes.now.windSpeed,
        humidity: nowRes.now.humidity,
        vis: nowRes.now.vis,
        tempMin: forecastRes?.daily?.[0]?.tempMin || 'N/A',
        tempMax: forecastRes?.daily?.[0]?.tempMax || 'N/A',
        obsTime: formatTime(nowRes.now.obsTime)
      }
    }


    if (forecastRes && forecastRes.daily) {
      forecastData.value = forecastRes.daily
    } else {
      forecastData.value = []
    }


    if (nowRes && cityInput.value && !searchHistory.value.includes(cityInput.value)) {
      searchHistory.value.unshift(cityInput.value)
      if (searchHistory.value.length > 8) searchHistory.value.pop()
      localStorage.setItem('weatherHistory', JSON.stringify(searchHistory.value))
    }

    // 渲染图表
    nextTick(() => {
      if (forecastData.value.length > 0) {
        renderChart()
      } else if (chartInstance) {
        chartInstance.dispose()
        chartInstance = null
      }
    })

  } catch (err) {
    console.error('❌ 天气查询错误:', err)
    error.value = err.message || '获取天气数据失败，请检查网络连接和API配置'
    currentWeather.value = null
    forecastData.value = []
  } finally {
    loading.value = false
    isFetching = false
  }
}


const renderChart = () => {
  if (!chartRef.value || forecastData.value.length === 0) {
    console.log('图表渲染跳过: 缺少容器或数据')
    return
  }

  if (chartInstance) {
    chartInstance.dispose()
  }

  chartInstance = echarts.init(chartRef.value)
  
  const dates = forecastData.value.map(item => formatDate(item.fxDate))
  const maxTemps = forecastData.value.map(item => parseInt(item.tempMax) || 0)
  const minTemps = forecastData.value.map(item => parseInt(item.tempMin) || 0)
  const avgTemps = forecastData.value.map(item => 
    Math.round(((parseInt(item.tempMax) || 0) + (parseInt(item.tempMin) || 0)) / 2)
  )

  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      formatter: function(params) {
        return `${params[0].axisValue}<br/>
                ${params[0].marker}最高: ${params[0].data}°C<br/>
                ${params[1].marker}最低: ${params[1].data}°C`
      }
    },
    legend: {
      data: ['最高温度', '最低温度', '平均温度'],
      textStyle: {
        color: theme.value === 'dark' ? '#fff' : '#333'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: {
        lineStyle: {
          color: theme.value === 'dark' ? '#666' : '#ccc'
        }
      },
      axisLabel: {
        color: theme.value === 'dark' ? '#999' : '#666'
      }
    },
    yAxis: {
      type: 'value',
      name: '温度 (°C)',
      axisLine: {
        lineStyle: {
          color: theme.value === 'dark' ? '#666' : '#ccc'
        }
      },
      axisLabel: {
        color: theme.value === 'dark' ? '#999' : '#666'
      },
      splitLine: {
        lineStyle: {
          type: 'dashed',
          color: theme.value === 'dark' ? '#333' : '#eee'
        }
      }
    },
    series: [
      {
        name: '最高温度',
        type: 'line',
        smooth: true,
        data: maxTemps,
        itemStyle: { color: '#ff6b6b' },
        lineStyle: { width: 3 }
      },
      {
        name: '最低温度',
        type: 'line',
        smooth: true,
        data: minTemps,
        itemStyle: { color: '#4dabf7' },
        lineStyle: { width: 3 }
      },
      {
        name: '平均温度',
        type: 'line',
        smooth: true,
        data: avgTemps,
        itemStyle: { color: '#40c057' },
        lineStyle: { width: 2, type: 'dashed' }
      }
    ]
  }

  chartInstance.setOption(option)
  console.log('📈 图表渲染完成')


  const resizeHandler = () => chartInstance?.resize()
  window.removeEventListener('resize', resizeHandler)
  window.addEventListener('resize', resizeHandler)
}


watch(theme, () => {
  if (chartInstance && forecastData.value.length > 0) {
    renderChart()
  }
})


onMounted(() => {
  if (hasMounted) return
  hasMounted = true

  const savedTheme = localStorage.getItem('weatherTheme')
  if (savedTheme) theme.value = savedTheme

  const savedHistory = localStorage.getItem('weatherHistory')
  if (savedHistory) {
    try {
      searchHistory.value = JSON.parse(savedHistory)
    } catch (e) {
      console.log(' 解析搜索历史失败:', e)
    }
  }

  setTimeout(() => {
    searchWeather()
  }, 500)
})
</script>

<style scoped>
.weather-content {
  animation: fadeIn 0.5s ease;
}
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>