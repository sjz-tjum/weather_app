import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'weatherTheme'

/** 主题（浅色/深色），持久化到 localStorage */
export const useThemeStore = defineStore('theme', () => {
  const saved = localStorage.getItem(STORAGE_KEY) as Theme | null
  const theme = ref<Theme>(saved === 'dark' || saved === 'light' ? saved : 'light')

  watch(theme, (val) => localStorage.setItem(STORAGE_KEY, val))

  const toggleTheme = () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  return { theme, toggleTheme }
})
