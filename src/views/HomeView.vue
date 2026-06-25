<template>
  <div class="home">
    <!-- 搜索区：输入城市名 → 搜索 → 加入「我的城市」 -->
    <div class="search-container">
      <input
        v-model="keyword"
        @keyup.enter="search"
        placeholder="搜索城市，例如：北京、上海、London"
        class="search-input"
      />
      <button @click="search" :disabled="searching" class="search-button">
        {{ searching ? '搜索中…' : '搜索' }}
      </button>
    </div>

    <!-- 搜索结果下拉：点击即可加入列表 -->
    <div v-if="results.length > 0" class="search-results">
      <div
        v-for="loc in results"
        :key="loc.id"
        class="search-result-item"
        @click="add(loc)"
      >
        <span>📍 {{ loc.name }} <small>{{ loc.adm1 }} · {{ loc.country }}</small></span>
        <span class="add-tag">{{ hasCity(loc.id) ? '已添加' : '+ 添加' }}</span>
      </div>
    </div>

    <!-- 提示信息 -->
    <div v-if="message" class="status-message" :class="{ error: isError }">{{ message }}</div>

    <!-- 我的城市标题 -->
    <h2 class="section-title">⭐ 我的城市 <small>（拖拽卡片可排序）</small></h2>

    <!-- 空状态 -->
    <div v-if="cities.length === 0" class="status-message">
      还没有城市，搜索并添加一个吧 🔍
    </div>

    <!-- 城市卡片网格：每张卡片可拖拽排序，点击进入详情 -->
    <div class="city-grid">
      <div
        v-for="(city, index) in cities"
        :key="city.id"
        class="city-card-wrap"
        :class="{ dragging: dragIndex === index, 'drag-over': overIndex === index }"
        draggable="true"
        @dragstart="onDragStart(index)"
        @dragover.prevent="onDragOver(index)"
        @drop="onDrop(index)"
        @dragend="onDragEnd"
        @click="openDetail(city.id)"
      >
        <CityCard :city="city" @remove="removeCity" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CityCard from '../components/CityCard.vue'
import { useCities } from '../composables/useCities'
import { lookupCity } from '../composables/useWeather'
import type { GeoLocation } from '../types/weather'

const router = useRouter()
const { cities, addCity, removeCity, hasCity, reorder } = useCities()

// ---------- 搜索 ----------
const keyword = ref('')
const results = ref<GeoLocation[]>([])
const searching = ref(false)
const message = ref('')
const isError = ref(false)

const search = async () => {
  if (!keyword.value.trim()) return
  searching.value = true
  message.value = ''
  isError.value = false
  try {
    results.value = await lookupCity(keyword.value.trim())
    if (results.value.length === 0) {
      message.value = `未找到城市：${keyword.value}`
      isError.value = true
    }
  } catch (e) {
    console.error('搜索失败:', e)
    message.value = '搜索失败，请检查网络或 API 配置'
    isError.value = true
  } finally {
    searching.value = false
  }
}

// 把搜索结果加入「我的城市」
const add = (loc: GeoLocation) => {
  const ok = addCity({
    id: loc.id,
    name: loc.name,
    adm: loc.adm1 || loc.adm2 || '',
    country: loc.country
  })
  message.value = ok ? `已添加：${loc.name}` : `${loc.name} 已在列表中`
  isError.value = false
}

// ---------- 进入详情 ----------
const openDetail = (id: string) => {
  // 拖拽过程中不触发跳转
  if (dragIndex.value !== null) return
  router.push(`/city/${id}`)
}

// ---------- 原生 HTML5 拖拽排序 ----------
const dragIndex = ref<number | null>(null) // 当前被拖拽的卡片索引
const overIndex = ref<number | null>(null) // 当前悬停目标索引

const onDragStart = (index: number) => {
  dragIndex.value = index
}

const onDragOver = (index: number) => {
  overIndex.value = index
}

const onDrop = (index: number) => {
  if (dragIndex.value !== null) {
    reorder(dragIndex.value, index)
  }
  onDragEnd()
}

const onDragEnd = () => {
  dragIndex.value = null
  overIndex.value = null
}
</script>
