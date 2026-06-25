<template>
  <!-- echarts 图表挂载容器 -->
  <div ref="chartRef" class="chart"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import type { DailyData } from '../types/weather'
import { formatDate } from '../utils/format'
import type { Theme } from '../composables/useTheme'

// 接收七日预报数据与当前主题
const props = defineProps<{
  daily: DailyData[]
  theme: Theme
}>()

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

// 根据数据与主题渲染温度趋势折线图（最高/最低/平均三条线）
const renderChart = () => {
  if (!chartRef.value || props.daily.length === 0) return

  if (chartInstance) {
    chartInstance.dispose()
  }
  chartInstance = echarts.init(chartRef.value)

  const dates = props.daily.map((d) => formatDate(d.fxDate))
  const maxTemps = props.daily.map((d) => parseInt(d.tempMax) || 0)
  const minTemps = props.daily.map((d) => parseInt(d.tempMin) || 0)
  const avgTemps = props.daily.map((d) =>
    Math.round(((parseInt(d.tempMax) || 0) + (parseInt(d.tempMin) || 0)) / 2)
  )

  const isDark = props.theme === 'dark'

  chartInstance.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) =>
        `${params[0].axisValue}<br/>` +
        `${params[0].marker}最高: ${params[0].data}°C<br/>` +
        `${params[1].marker}最低: ${params[1].data}°C`
    },
    legend: {
      data: ['最高温度', '最低温度', '平均温度'],
      textStyle: { color: isDark ? '#fff' : '#333' }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: dates,
      axisLine: { lineStyle: { color: isDark ? '#666' : '#ccc' } },
      axisLabel: { color: isDark ? '#999' : '#666' }
    },
    yAxis: {
      type: 'value',
      name: '温度 (°C)',
      axisLine: { lineStyle: { color: isDark ? '#666' : '#ccc' } },
      axisLabel: { color: isDark ? '#999' : '#666' },
      splitLine: { lineStyle: { type: 'dashed', color: isDark ? '#333' : '#eee' } }
    },
    series: [
      { name: '最高温度', type: 'line', smooth: true, data: maxTemps, itemStyle: { color: '#ff6b6b' }, lineStyle: { width: 3 } },
      { name: '最低温度', type: 'line', smooth: true, data: minTemps, itemStyle: { color: '#4dabf7' }, lineStyle: { width: 3 } },
      { name: '平均温度', type: 'line', smooth: true, data: avgTemps, itemStyle: { color: '#40c057' }, lineStyle: { width: 2, type: 'dashed' } }
    ]
  })
}

// 窗口缩放时自适应
const handleResize = () => chartInstance?.resize()

onMounted(() => {
  nextTick(renderChart)
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})

// 数据或主题变化时重绘
watch(
  () => [props.daily, props.theme],
  () => nextTick(renderChart),
  { deep: true }
)
</script>
