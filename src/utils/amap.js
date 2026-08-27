// 高德封装：JS API 加载器（地图引擎用）+ 地理编码/输入提示/骑行路线规划（REST Web服务，含限流重试）
import AMapLoader from '@amap/amap-jsapi-loader'
import settings from '../composables/useSettings'

let AMapPromise = null

/** 加载高德 JS API（地图引擎用，单例） */
export function loadAMap() {
  if (!AMapPromise) {
    const key = settings.amapKey.trim()
    if (!key) return Promise.reject(new Error('未配置高德 Key'))
    AMapPromise = AMapLoader.load({
      key,
      version: '2.0',
      plugins: ['AMap.Scale', 'AMap.ToolBar']
    })
  }
  return AMapPromise
}

function amapKey() {
  const key = settings.amapKey.trim()
  if (!key) throw new Error('未配置高德 Key')
  return key
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

/** 高德 REST 请求：遇到 QPS 限流自动退避重试 */
async function amapGet(url, retries = 4) {
  let last = null
  for (let i = 0; i <= retries; i++) {
    const res = await fetch(url)
    last = await res.json()
    const info = last.info || last.errmsg || ''
    if (info === 'CUQPS_HAS_EXCEEDED_THE_LIMIT' && i < retries) {
      await sleep(500 * (i + 1)) // 500ms、1000ms、1500ms… 退避
      continue
    }
    return last
  }
  return last
}

function friendlyError(data) {
  const info = data.errmsg || data.info || ''
  if (info === 'CUQPS_HAS_EXCEEDED_THE_LIMIT') return '请求过于频繁，请稍后再试（高德接口限流）'
  if (info === 'DAILY_QUERY_OVER_LIMIT') return '今日高德接口调用次数已达上限，请明天再试'
  return `高德骑行规划失败：${info || '未找到路线'}`
}

/** 地理编码：文本 -> 坐标（返回 GCJ-02）—— 高德 REST v3 */
export async function geocode(query) {
  const url = `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(query)}&key=${amapKey()}`
  const data = await amapGet(url)
  if (data.status === '1' && data.geocodes && data.geocodes.length) {
    const g = data.geocodes[0]
    const [lng, lat] = String(g.location).split(',').map(Number)
    return [{ name: g.formatted_address || query, lng, lat }]
  }
  return []
}

/** 输入提示：模糊关键词 -> 联想结果（返回 GCJ-02） */
export async function inputTips(keywords) {
  const url = `https://restapi.amap.com/v3/assistant/inputtips?keywords=${encodeURIComponent(keywords)}&city=${encodeURIComponent('上海')}&key=${amapKey()}`
  const data = await amapGet(url)
  return (data.tips || [])
    .map(t => {
      const [lng, lat] = String(t.location || '').split(',').map(Number)
      return {
        name: t.name,
        district: t.district || '',
        address: typeof t.address === 'string' ? t.address : '',
        lng,
        lat
      }
    })
    .filter(t => !isNaN(t.lng) && !isNaN(t.lat))
}

/** 骑行路线规划 —— 高德 REST v4（返回 GCJ-02 坐标数组） */
export async function cyclingRoute(points) {
  const origin = `${points[0].lng},${points[0].lat}`
  const dest = `${points[points.length - 1].lng},${points[points.length - 1].lat}`
  const url = `https://restapi.amap.com/v4/direction/bicycling?origin=${origin}&destination=${dest}&key=${amapKey()}`
  const data = await amapGet(url)
  const path = data.data && data.data.paths && data.data.paths[0]
  if (!path) throw new Error(friendlyError(data))

  const coordinates = []
  ;(path.steps || []).forEach(step => {
    String(step.polyline || '').split(';').filter(Boolean).forEach(p => {
      const [lng, lat] = p.split(',').map(Number)
      if (!isNaN(lng) && !isNaN(lat)) coordinates.push([lng, lat])
    })
  })
  if (!coordinates.length) {
    coordinates.push([points[0].lng, points[0].lat], [points[points.length - 1].lng, points[points.length - 1].lat])
  }
  return {
    distance: parseFloat(path.distance) || 0,
    duration: parseFloat(path.duration) || 0,
    coordinates
  }
}

/** 途经多点：骑行接口不支持 waypoints，逐段规划后拼接（返回 GCJ-02 坐标数组） */
export async function cyclingRouteThrough(points) {
  if (!points || points.length < 2) throw new Error('至少需要两个点位')
  if (points.length === 2) return cyclingRoute(points)
  const segs = []
  for (let i = 0; i < points.length - 1; i++) {
    if (i > 0) await sleep(400) // 控制 QPS，避免连续请求触发限流
    segs.push(await cyclingRoute([points[i], points[i + 1]]))
  }
  const coordinates = []
  let distance = 0
  let duration = 0
  segs.forEach((seg, idx) => {
    distance += seg.distance
    duration += seg.duration
    seg.coordinates.forEach((c, j) => {
      if (idx > 0 && j === 0) return // 跳过每段起点（与上一段终点重复）
      coordinates.push(c)
    })
  })
  return { distance, duration, coordinates }
}
