import settings from '../composables/useSettings'

export function hasToken() {
  return !!settings.mapboxToken.trim()
}

/** 地理编码：文本 -> 坐标（proximity 偏向上海演示区，便于模糊地名命中本地城市） */
export async function geocode(query) {
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?limit=3&language=zh-CN&proximity=121.44,31.20&access_token=${settings.mapboxToken}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Geocoding ${res.status}`)
  const data = await res.json()
  return (data.features || []).map(f => ({
    name: f.place_name,
    lng: f.center[0],
    lat: f.center[1]
  }))
}

/** 骑行路线规划（Mapbox Directions，profile=cycling） */
export async function cyclingRoute(points) {
  const coords = points.map(p => `${p.lng},${p.lat}`).join(';')
  const url = `https://api.mapbox.com/directions/v5/mapbox/cycling/${coords}?geometries=geojson&overview=full&language=zh-CN&access_token=${settings.mapboxToken}`
  const res = await fetch(url)
  const data = await res.json()
  if (!res.ok) {
    const code = data.code || res.status
    const msg = data.message || '未知错误'
    throw new Error(`路线规划失败 (${code})：${msg}`)
  }
  const route = data.routes && data.routes[0]
  if (!route) throw new Error('未找到可行路线（两点间可能无骑行道路）')
  return {
    distance: route.distance, // 米
    duration: route.duration, // 秒
    geometry: route.geometry // GeoJSON LineString
  }
}

/** 两点间距离（米） */
export function haversine(a, b) {
  const R = 6371000
  const toRad = d => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

/** 距离 -> 点到线段的最短距离（米），用于判断 POI 是否在路线附近 */
export function pointToSegmentDistance(p, a, b) {
  const x = p.lng, y = p.lat, x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1]
  const dx = x2 - x1, dy = y2 - y1
  const len2 = dx * dx + dy * dy
  let t = len2 ? ((x - x1) * dx + (y - y1) * dy) / len2 : 0
  t = Math.max(0, Math.min(1, t))
  const px = x1 + t * dx, py = y1 + t * dy
  return haversine({ lng: x, lat: y }, { lng: px, lat: py })
}

export function formatDistance(m) {
  return m < 1000 ? `${Math.round(m)} 米` : `${(m / 1000).toFixed(1)} 公里`
}

export function formatDuration(s) {
  const min = Math.round(s / 60)
  return min < 60 ? `${min} 分钟` : `${Math.floor(min / 60)} 小时 ${min % 60} 分`
}
