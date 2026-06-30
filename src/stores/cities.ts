import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { SavedCity } from '../types/weather'
import { listCitiesApi, addCityApi, removeCityApi, replaceCitiesApi } from '../api/cities'

const STORAGE_KEY = 'weatherCities'

/**
 * 「我的城市」状态：优先走后端 /api/cities；失败则回退 localStorage。
 * 后端可用时本地保留一份镜像，便于离线时显示。
 */
export const useCitiesStore = defineStore('cities', () => {
  const cities = ref<SavedCity[]>([])
  /** 后端是否可用：失败一次就降级为纯本地模式 */
  const backendAvailable = ref(true)
  const ready = ref(false)


  const readLocal = (): SavedCity[] => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []
      const list = JSON.parse(raw) as SavedCity[]
      return Array.isArray(list) ? list : []
    } catch {
      return []
    }
  }
  const writeLocal = (list: SavedCity[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  }


  watch(cities, (val) => writeLocal(val), { deep: true })

  /** 拉取初始数据：后端 → 本地 → 预置北京 */
  const load = async () => {
    try {
      cities.value = await listCitiesApi()
      backendAvailable.value = true
    } catch (e) {
      console.warn('后端不可用，降级到 localStorage:', e)
      backendAvailable.value = false
      cities.value = readLocal()
    }
    if (cities.value.length === 0) {
      cities.value = [{ id: '101010100', name: '北京', adm: '北京市', country: '中国' }]
      // 如果后端可用，把默认城市也同步过去
      if (backendAvailable.value) {
        try {
          await addCityApi(cities.value[0])
        } catch {
          /* 忽略 */
        }
      }
    }
    ready.value = true
  }

  const addCity = async (city: SavedCity): Promise<boolean> => {
    if (cities.value.some((c) => c.id === city.id)) return false
    cities.value.push(city)
    if (backendAvailable.value) {
      try {
        cities.value = await addCityApi(city)
      } catch (e) {
        console.warn('addCity 后端失败，已保存到本地:', e)
        backendAvailable.value = false
      }
    }
    return true
  }

  const removeCity = async (id: string) => {
    cities.value = cities.value.filter((c) => c.id !== id)
    if (backendAvailable.value) {
      try {
        cities.value = await removeCityApi(id)
      } catch (e) {
        console.warn('removeCity 后端失败，已在本地删除:', e)
        backendAvailable.value = false
      }
    }
  }

  const hasCity = (id: string) => cities.value.some((c) => c.id === id)

  const reorder = async (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return
    if (from >= cities.value.length || to >= cities.value.length) return
    const list = [...cities.value]
    const [moved] = list.splice(from, 1)
    list.splice(to, 0, moved)
    cities.value = list
    if (backendAvailable.value) {
      try {
        await replaceCitiesApi(list)
      } catch (e) {
        console.warn('reorder 同步失败，仅本地生效:', e)
        backendAvailable.value = false
      }
    }
  }

  return { cities, ready, backendAvailable, load, addCity, removeCity, hasCity, reorder }
})
