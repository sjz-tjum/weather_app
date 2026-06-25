import { ref, watch } from 'vue'

// 主题类型：浅色 / 深色
export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'weatherTheme'

// 模块级单例状态：整个应用共享同一份主题
const theme = ref<Theme>('light')

// 初始化：从 localStorage 读取上次选择
const saved = localStorage.getItem(STORAGE_KEY) as Theme | null
if (saved === 'light' || saved === 'dark') {
  theme.value = saved
}

// 主题变化时持久化
watch(theme, (val) => {
  localStorage.setItem(STORAGE_KEY, val)
})

/** 主题管理：提供当前主题与切换方法 */
export function useTheme() {
  const toggleTheme = () => {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }
  return { theme, toggleTheme }
}
