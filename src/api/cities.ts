import axios from 'axios'
import type { SavedCity } from '../types/weather'

const http = axios.create({
  baseURL: '/api',
  timeout: 8000
})

interface CitiesResp {
  code: number
  data: SavedCity[]
  message?: string
}

export async function listCitiesApi(): Promise<SavedCity[]> {
  const { data } = await http.get<CitiesResp>('/cities')
  return data.data ?? []
}

export async function addCityApi(city: SavedCity): Promise<SavedCity[]> {
  const { data } = await http.post<CitiesResp>('/cities', city)
  return data.data ?? []
}

export async function removeCityApi(id: string): Promise<SavedCity[]> {
  const { data } = await http.delete<CitiesResp>(`/cities/${id}`)
  return data.data ?? []
}

export async function replaceCitiesApi(list: SavedCity[]): Promise<SavedCity[]> {
  const { data } = await http.put<CitiesResp>('/cities', { list })
  return data.data ?? []
}
