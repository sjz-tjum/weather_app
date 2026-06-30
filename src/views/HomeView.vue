<template>
  <div class="home">
    <div class="search-container">
      <n-input
        v-model:value="keyword"
        placeholder="搜索城市，例如：北京、上海、London"
        clearable
        size="large"
        @keyup.enter="search"
      >
        <template #prefix>🔍</template>
      </n-input>
      <n-button type="primary" size="large" :loading="searching" @click="search">搜索</n-button>
    </div>


    <div v-if="results.length > 0" class="search-results">
      <div
        v-for="loc in results"
        :key="loc.id"
        class="search-result-item"
        @click="add(loc)"
      >
        <span>📍 {{ loc.name }} <small>{{ loc.adm1 }} · {{ loc.country }}</small></span>
        <span class="add-tag">{{ store.hasCity(loc.id) ? '已添加' : '+ 添加' }}</span>
      </div>
    </div>

    <!-- 我的城市标题 -->
    <h2 class="section-title">⭐ 我的城市 <small>（拖拽卡片可排序）</small></h2>

    <!-- 后端不可用提示 -->
    <n-alert
      v-if="store.ready && !store.backendAvailable"
      type="warning"
      :show-icon="true"
      style="margin-bottom: 16px"
    >
      后端服务未连接，「我的城市」当前只保存在浏览器本地。运行 <code>npm run server</code> 启动后端。
    </n-alert>


    <n-empty v-if="store.ready && store.cities.length === 0" description="还没有城市，搜索并添加一个吧" />


    <div class="city-grid">
      <div
        v-for="(city, index) in store.cities"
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
        <CityCard :city="city" @remove="onRemove" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { NInput, NButton, NAlert, NEmpty, useMessage } from 'naive-ui'
import CityCard from '../components/CityCard.vue'
import { useCitiesStore } from '../stores/cities'
import { lookupCity } from '../composables/useWeather'
import { describeError } from '../utils/errors'
import type { GeoLocation } from '../types/weather'

const router = useRouter()
const message = useMessage()
const store = useCitiesStore()

onMounted(() => {
  if (!store.ready) store.load()
})


const keyword = ref('')
const results = ref<GeoLocation[]>([])
const searching = ref(false)

const search = async () => {
  if (!keyword.value.trim()) return
  searching.value = true
  try {
    results.value = await lookupCity(keyword.value.trim())
    if (results.value.length === 0) {
      message.warning(`未找到城市：${keyword.value}`)
    }
  } catch (e) {
    message.error(describeError(e))
  } finally {
    searching.value = false
  }
}

const add = async (loc: GeoLocation) => {
  const ok = await store.addCity({
    id: loc.id,
    name: loc.name,
    adm: loc.adm1 || loc.adm2 || '',
    country: loc.country
  })
  if (ok) message.success(`已添加：${loc.name}`)
  else message.info(`${loc.name} 已在列表中`)
}

const onRemove = async (id: string) => {
  await store.removeCity(id)
  message.success('已删除')
}

const openDetail = (id: string) => {
  if (dragIndex.value !== null) return
  router.push(`/city/${id}`)
}

// ---------- 原生 HTML5 拖拽排序 ----------
const dragIndex = ref<number | null>(null)
const overIndex = ref<number | null>(null)

const onDragStart = (index: number) => {
  dragIndex.value = index
}
const onDragOver = (index: number) => {
  overIndex.value = index
}
const onDrop = (index: number) => {
  if (dragIndex.value !== null) store.reorder(dragIndex.value, index)
  onDragEnd()
}
const onDragEnd = () => {
  dragIndex.value = null
  overIndex.value = null
}
</script>
