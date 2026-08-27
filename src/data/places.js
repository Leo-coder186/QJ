// 本地地名词典：合并演示 POI（Mapbox 国际版对中文 POI 解析不准，故优先本地匹配）
import { allPoi } from './routes'
import { stories } from './stories'

export const localPlaces = (() => {
  const map = new Map()
  const push = p => {
    if (!map.has(p.name)) map.set(p.name, { name: p.name, lng: p.lng, lat: p.lat, cat: p.cat })
  }
  allPoi.forEach(p => push(p))
  stories.forEach(s => push({ name: s.name, lng: s.lng, lat: s.lat, cat: s.cat }))
  return [...map.values()]
})()

// 常用别名（用户输入简称也能匹配）
const aliases = {
  '徐家汇': '徐家汇天主教堂',
  '天主教堂': '徐家汇天主教堂',
  '武康路': '武康大楼',
  '图书馆': '上海图书馆',
  '话剧中心': '上海话剧艺术中心'
}

export function lookupLocalPlace(query) {
  const q = String(query || '').trim()
  if (!q) return null
  const resolved = aliases[q] || q
  let hit = localPlaces.find(p => p.name === resolved)
  if (!hit) hit = localPlaces.find(p => p.name.includes(resolved) || resolved.includes(p.name))
  return hit || null
}
