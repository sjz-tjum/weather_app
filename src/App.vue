<template>
  <!-- Naive UI 配置 + 消息容器 -->
  <n-config-provider :theme="naiveTheme" :theme-overrides="themeOverrides" :locale="zhCN" :date-locale="dateZhCN">
    <n-message-provider>
      <n-dialog-provider>
        <!-- 根容器：根据主题切换浅色/深色 class -->
        <div :class="themeStore.theme" class="app">
          <div class="container">
            <header class="app-header">
              <h1 @click="goHome">🌤️ 智能天气</h1>
              <n-button quaternary size="small" @click="themeStore.toggleTheme">
                {{ themeStore.theme === 'dark' ? '☀️ 浅色' : '🌙 深色' }}
              </n-button>
            </header>

            <router-view />
          </div>
        </div>
      </n-dialog-provider>
    </n-message-provider>
  </n-config-provider>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  NConfigProvider,
  NMessageProvider,
  NDialogProvider,
  NButton,
  darkTheme,
  zhCN,
  dateZhCN
} from 'naive-ui'
import { useThemeStore } from './stores/theme'

const router = useRouter()
const themeStore = useThemeStore()

// 主题映射到 Naive UI：light → null（默认浅色），dark → darkTheme
const naiveTheme = computed(() => (themeStore.theme === 'dark' ? darkTheme : null))

// 让 Naive UI 主色与现有 CSS 变量保持一致
const themeOverrides = {
  common: {
    primaryColor: '#1890ff',
    primaryColorHover: '#40a9ff',
    primaryColorPressed: '#096dd9'
  }
}

const goHome = () => router.push('/')
</script>
