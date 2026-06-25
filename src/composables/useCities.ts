import { ref, watch } from 'vue'
import type { SavedCity } from '../types/weather'

const STORAGE_KEY = 'weatherCities'

// 模块级单例：整个应用共享同一份「我的城市」列表
const cities = ref<SavedCity[]>([])

// 从 localStorage 读取初始数据；首次使用时预置「北京」
const raw = localStorage.getItem(STORAGE_KEY)
if (raw) {
  try {
    cities.value = JSON.parse(raw) as SavedCity[]
  } catch (e) {
    console.warn('解析城市列表失败:', e)
    cities.value = []
  }
}
if (cities.value.length === 0) {
  cities.value = [{ id: '101010100', name: '北京', adm: '北京市', country: '中国' }]
}

// 列表变化时深度持久化
watch(
  cities,
  (val) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
  },
  { deep: true }
)

/** 「我的城市」列表管理：增删、判重、拖拽重排 */
export function useCities() {
  /** 添加城市（按 id 去重） */
  const addCity = (city: SavedCity): boolean => {
    if (cities.value.some((c) => c.id === city.id)) {
      return false // 已存在
    }
    cities.value.push(city)
    return true
  }

  /** 根据 id 删除城市 */
  const removeCity = (id: string) => {
    cities.value = cities.value.filter((c) => c.id !== id)
  }

  /** 是否已收藏 */
  const hasCity = (id: string) => cities.value.some((c) => c.id === id)

  /** 拖拽重排：把 from 位置的元素移动到 to 位置 */
  const reorder = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return
    if (from >= cities.value.length || to >= cities.value.length) return
    const list = [...cities.value]
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
    cities.value = list
  }

  return { cities, addCity, removeCity, hasCity, reorder }
}
