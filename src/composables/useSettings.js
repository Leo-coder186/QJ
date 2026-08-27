import { reactive } from 'vue'

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    // 空字符串/空白也视为未设置，回退到 .env 默认值（避免空值覆盖 .env 里的 key）
    return v && v.trim() ? v : fallback
  } catch {
    return fallback
  }
}

export const settings = reactive({
  mapboxToken: read('qiji_mapbox_token', import.meta.env.VITE_MAPBOX_TOKEN || ''),
  amapKey: read('qiji_amap_key', import.meta.env.VITE_AMAP_KEY || ''),
  deepseekKey: read('qiji_deepseek_key', import.meta.env.VITE_DEEPSEEK_API_KEY || ''),
  nickname: read('qiji_nickname', '骑行者'),
  avatar: read('qiji_avatar', '🚴'),
  mapEngine: read('qiji_map_engine', 'amap'), // 'amap' | 'mapbox'
  mapTheme: read('qiji_map_theme', 'day') // 'day' | 'night'
})

export function saveSettings() {
  try {
    localStorage.setItem('qiji_mapbox_token', settings.mapboxToken)
    localStorage.setItem('qiji_amap_key', settings.amapKey)
    localStorage.setItem('qiji_deepseek_key', settings.deepseekKey)
    localStorage.setItem('qiji_nickname', settings.nickname)
    localStorage.setItem('qiji_avatar', settings.avatar)
    localStorage.setItem('qiji_map_engine', settings.mapEngine)
    localStorage.setItem('qiji_map_theme', settings.mapTheme)
  } catch {}
}

export default settings
