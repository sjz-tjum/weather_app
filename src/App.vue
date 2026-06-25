<template>
  <!-- 根容器：根据主题切换浅色/深色 class -->
  <div :class="theme" class="app">
    <div class="container">
      <!-- 全局头部：标题（点击回首页） + 主题切换 -->
      <header class="app-header">
        <h1 @click="goHome">🌤️ 智能天气</h1>
        <button @click="toggleTheme" class="theme-toggle">
          {{ theme === 'dark' ? '☀️ 浅色' : '🌙 深色' }}
        </button>
      </header>

      <!-- 路由出口：首页 / 详情页 -->
      <router-view />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useTheme } from './composables/useTheme'

const router = useRouter()
const { theme, toggleTheme } = useTheme()

// 点击标题返回首页
const goHome = () => router.push('/')
</script>
