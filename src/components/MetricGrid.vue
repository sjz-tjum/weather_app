<template>
  <!-- 天气指标网格：传入若干指标项，自适应排布 -->
  <div class="metric-grid">
    <div v-for="item in items" :key="item.label" class="metric-item">
      <span class="metric-icon">{{ item.icon }}</span>
      <span class="metric-label">{{ item.label }}</span>
      <span class="metric-value">{{ item.value }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
// 单个指标项结构
export interface MetricItem {
  icon: string
  label: string
  value: string
}

defineProps<{
  items: MetricItem[]
}>()
</script>
