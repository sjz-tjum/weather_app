// ============================================================
// 通用格式化 / 辅助工具
// ============================================================


export function getWeatherIcon(iconCode: string): string {
  return `https://cdn.heweather.com/cond_icon/${iconCode}.png`
}


export function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
    weekday: 'short'
  })
}


export function formatTime(timeStr?: string): string {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}


export function formatHour(timeStr: string): string {
  const date = new Date(timeStr)
  return `${date.getHours()}时`
}


export function airColor(category: string): string {
  const map: Record<string, string> = {
    优: '#52c41a',
    良: '#a0d911',
    轻度污染: '#faad14',
    中度污染: '#fa8c16',
    重度污染: '#f5222d',
    严重污染: '#a8071a'
  }
  return map[category] || '#1890ff'
}
