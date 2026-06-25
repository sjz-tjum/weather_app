<template>
  <!-- 城市卡片：展示城市名 + 实时天气预览，提供删除按钮 -->
  <div class="city-card">
    <!-- 删除按钮（右上角） -->
    <button class="city-remove" title="删除城市" @click.stop="$emit('remove', city.id)">✕</button>

    <div class="city-card-head">
      <div class="city-name">{{ city.name }}</div>
      <div class="city-adm">{{ city.adm }}</div>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="city-card-body muted">加载中…</div>

    <!-- 加载失败 -->
    <div v-else-if="error" class="city-card-body muted">数据获取失败</div>

    <!-- 实时预览 -->
    <div v-else-if="now" class="city-card-body">
      <img :src="getWeatherIcon(now.icon)" :alt="now.text" class="city-icon" />
      <div class="city-temp">{{ now.temp }}°C</div>
      <div class="city-text">{{ now.text }}</div>
      <div class="city-mini">
        <span>💧 {{ now.humidity }}%</span>
        <span>💨 {{ now.windSpeed }} km/h</span>
      </div>
    </div>

    <!-- 拖拽提示 -->
    <div class="city-drag-hint">⠿ 拖拽排序</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { SavedCity, NowData } from '../types/weather'
import { getNow } from '../composables/useWeather'
import { getWeatherIcon } from '../utils/format'

const props = defineProps<{
  city: SavedCity
}>()

defineEmits<{
  (e: 'remove', id: string): void
}>()

const now = ref<NowData | null>(null)
const loading = ref(true)
const error = ref(false)

// 卡片挂载时拉取该城市的实时天气作为预览
onMounted(async () => {
  try {
    now.value = await getNow(props.city.id)
  } catch (e) {
    console.error('城市预览获取失败:', props.city.name, e)
    error.value = true
  } finally {
    loading.value = false
  }
})
</script>
