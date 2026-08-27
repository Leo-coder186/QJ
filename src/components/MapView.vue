<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import mapboxgl from 'mapbox-gl'
import { settings, saveSettings } from '../composables/useSettings'
import { gcj02ToWgs84 } from '../utils/coord'
import { loadAMap } from '../utils/amap'

const props = defineProps({
  center: { type: Array, default: () => [121.445, 31.205] },
  zoom: { type: Number, default: 13 }
})
const emit = defineEmits(['ready'])

const el = ref(null)
const tokenInput = ref('')
const amapInput = ref('')
const initError = ref('')

const hasMapbox = computed(() => !!settings.mapboxToken.trim())
const hasAmap = computed(() => !!settings.amapKey.trim())
const showPrompt = computed(() => !hasMapbox.value && !hasAmap.value)

const effectiveEngine = computed(() => {
  if (settings.mapEngine === 'amap' && hasAmap.value) return 'amap'
  if (settings.mapEngine === 'amap' && !hasAmap.value && hasMapbox.value) return 'mapbox'
  if (settings.mapEngine === 'mapbox' && hasMapbox.value) return 'mapbox'
  if (settings.mapEngine === 'mapbox' && !hasMapbox.value && hasAmap.value) return 'amap'
  return hasAmap.value ? 'amap' : 'mapbox'
})

const MAPBOX_STYLES = { day: 'mapbox://styles/mapbox/light-v11', night: 'mapbox://styles/mapbox/dark-v11' }
const AMAP_STYLES = { day: 'amap://styles/whitesmoke', night: 'amap://styles/darkblue' }

let engine = null
let map = null
let AMap = null
let overlays = []
let disposed = false

// GCJ-02（内部标准）-> 当前引擎坐标
function cv(lng, lat) {
  if (engine === 'mapbox') {
    const w = gcj02ToWgs84(lng, lat)
    return [w.lng, w.lat]
  }
  return [lng, lat]
}

const api = {
  get engine() {
    return engine
  },
  clearOverlays() {
    overlays.forEach(o => {
      try {
        if (engine === 'mapbox') o.handle?.remove?.()
        else if (o.handle) map?.remove(o.handle)
      } catch {}
    })
    overlays = []
  },
  addPolyline({ id, coordinates, color, width = 4 }) {
    if (!map) return
    if (engine === 'mapbox') {
      const data = { type: 'Feature', geometry: { type: 'LineString', coordinates: coordinates.map(c => cv(c[0], c[1])) } }
      map.addSource(id, { type: 'geojson', data })
      map.addLayer({
        id, type: 'line', source: id,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': color, 'line-width': width, 'line-opacity': 0.9 }
      })
      overlays.push({ handle: { remove: () => { if (map.getLayer(id)) map.removeLayer(id); if (map.getSource(id)) map.removeSource(id) } } })
    } else {
      const line = new AMap.Polyline({ path: coordinates.map(c => [c[0], c[1]]), strokeColor: color, strokeWeight: width, strokeOpacity: 0.9, lineJoin: 'round', lineCap: 'round' })
      map.add(line)
      overlays.push({ handle: line })
    }
  },
  addCircle({ id, lng, lat, radius = 8, color }) {
    if (!map) return
    if (engine === 'mapbox') {
      const [x, y] = cv(lng, lat)
      map.addSource(id, { type: 'geojson', data: { type: 'Feature', geometry: { type: 'Point', coordinates: [x, y] } } })
      map.addLayer({ id, type: 'circle', source: id, paint: { 'circle-radius': radius, 'circle-color': color, 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } })
      overlays.push({ handle: { remove: () => { if (map.getLayer(id)) map.removeLayer(id); if (map.getSource(id)) map.removeSource(id) } } })
    } else {
      const c = new AMap.CircleMarker({ center: [lng, lat], radius, strokeColor: '#fff', strokeWeight: 2, fillColor: color, zIndex: 10 })
      map.add(c)
      overlays.push({ handle: c })
    }
  },
  addMarker({ lng, lat, element, popupHtml }) {
    if (!map) return
    if (engine === 'mapbox') {
      const [x, y] = cv(lng, lat)
      const mk = new mapboxgl.Marker({ element }).setLngLat([x, y]).addTo(map)
      if (popupHtml) mk.setPopup(new mapboxgl.Popup({ offset: 24 }).setHTML(popupHtml))
      overlays.push({ handle: mk })
    } else {
      const mk = new AMap.Marker({ position: [lng, lat], content: element, anchor: 'center', offset: new AMap.Pixel(0, 0) })
      map.add(mk)
      if (popupHtml) {
        const iw = new AMap.InfoWindow({ content: popupHtml, offset: new AMap.Pixel(0, -24) })
        element.addEventListener('click', () => iw.open(map, [lng, lat]))
        overlays.push({ handle: mk, infoWindow: iw })
      } else {
        overlays.push({ handle: mk })
      }
    }
  },
  fitBounds(coordinates, padding = 80) {
    if (!map || !coordinates || !coordinates.length) return
    if (engine === 'mapbox') {
      const b = new mapboxgl.LngLatBounds()
      coordinates.forEach(c => { const [x, y] = cv(c[0], c[1]); b.extend([x, y]) })
      map.fitBounds(b, { padding })
    } else {
      const lngs = coordinates.map(c => c[0])
      const lats = coordinates.map(c => c[1])
      map.setBounds(new AMap.Bounds([Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]))
    }
  },
  flyTo(center, zoom) {
    if (!map || !center) return
    if (engine === 'mapbox') {
      const [x, y] = cv(center[0], center[1])
      map.flyTo({ center: [x, y], zoom: zoom || map.getZoom() })
    } else {
      map.setZoomAndCenter(zoom || map.getZoom(), [center[0], center[1]], false, 400)
    }
  }
}

function destroyMap() {
  api.clearOverlays()
  if (map) {
    try {
      if (engine === 'mapbox') map.remove()
      else map.destroy()
    } catch {}
  }
  map = null
  engine = null
}

function initMapbox() {
  mapboxgl.accessToken = settings.mapboxToken.trim()
  engine = 'mapbox'
  const [x, y] = cv(props.center[0], props.center[1])
  map = new mapboxgl.Map({
    container: el.value,
    style: MAPBOX_STYLES[settings.mapTheme] || MAPBOX_STYLES.day,
    center: [x, y],
    zoom: props.zoom
  })
  map.addControl(new mapboxgl.NavigationControl(), 'top-right')
  map.on('load', () => emit('ready', api))
}

async function initAmap() {
  try {
    AMap = await loadAMap()
    if (disposed) return
    engine = 'amap'
    map = new AMap.Map(el.value, {
      zoom: props.zoom,
      center: [props.center[0], props.center[1]],
      viewMode: '2D'
    })
    try {
      map.setMapStyle(AMAP_STYLES[settings.mapTheme] || AMAP_STYLES.day)
    } catch {}
    // 移除高德自带的默认控件（缩放/控制栏），只保留自定义面板
    try {
      ;(map.getControls() || []).forEach(c => { try { map.removeControl(c) } catch {} })
    } catch {}
    emit('ready', api)
  } catch (e) {
    console.error(e)
    initError.value = e?.message || String(e)
  }
}

function init() {
  if (!el.value) return
  initError.value = ''
  if (effectiveEngine.value === 'amap' && hasAmap.value) initAmap()
  else if (effectiveEngine.value === 'mapbox' && hasMapbox.value) initMapbox()
}

function rebuild() {
  destroyMap()
  init()
}

function setEngine(e) {
  settings.mapEngine = e
  saveSettings()
}
function setTheme(t) {
  settings.mapTheme = t
  saveSettings()
}
function applyKeys() {
  settings.mapboxToken = tokenInput.value.trim()
  settings.amapKey = amapInput.value.trim()
  saveSettings()
  tokenInput.value = ''
  amapInput.value = ''
}

watch([effectiveEngine, () => settings.mapTheme], () => rebuild())

onMounted(init)
onBeforeUnmount(() => {
  disposed = true
  destroyMap()
})

defineExpose({
  getApi: () => api,
  getMap: () => map,
  getEngine: () => engine,
  flyTo(center, zoom) { api.flyTo(center, zoom) }
})
</script>

<template>
  <div class="map-wrap">
    <div ref="el" class="map-el"></div>

    <!-- 地图控制面板：引擎切换 + 昼夜切换 -->
    <div v-if="!showPrompt" class="map-controls">
      <div class="ctl-group">
        <button v-if="hasMapbox" class="ctl" :class="{ on: effectiveEngine === 'mapbox' }" @click="setEngine('mapbox')">Mapbox</button>
        <button v-if="hasAmap" class="ctl" :class="{ on: effectiveEngine === 'amap' }" @click="setEngine('amap')">高德</button>
      </div>
      <div class="ctl-group">
        <button class="ctl" :class="{ on: settings.mapTheme === 'day' }" title="白天" @click="setTheme('day')">☀️</button>
        <button class="ctl" :class="{ on: settings.mapTheme === 'night' }" title="黑夜" @click="setTheme('night')">🌙</button>
      </div>
    </div>

    <div v-if="initError" class="map-error">⚠️ {{ initError }}</div>

    <!-- 无 Key 提示 -->
    <div v-if="showPrompt" class="map-prompt">
      <div class="pt">🗺️ 需要配置地图 Key（Mapbox / 高德 任填其一）</div>
      <div class="key-row">
        <input v-model="tokenInput" placeholder="Mapbox Token（pk.eyJ1Ijoi...）" class="pt-input" />
        <input v-model="amapInput" placeholder="高德 Web端(JS API) Key" class="pt-input" />
        <button class="btn btn-primary btn-sm" :disabled="!tokenInput.trim() && !amapInput.trim()" @click="applyKeys">加载</button>
      </div>
      <div class="small muted mt8">也可在「我的 → 设置」或右上角 ⚙️ 里配置</div>
    </div>
  </div>
</template>

<style scoped>
.map-wrap { position: relative; width: 100%; height: 100%; }
.map-el { position: absolute; inset: 0; }
.map-controls {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ctl-group {
  display: flex;
  background: #fff;
  border-radius: 10px;
  box-shadow: var(--shadow);
  overflow: hidden;
}
.ctl {
  border: none;
  background: #fff;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
}
.ctl.on { background: var(--green); color: #fff; }
.map-error {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  border-radius: 10px;
  padding: 8px 14px;
  font-size: 13px;
}
.map-prompt {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  background: #f4f6f8;
  padding: 20px;
  z-index: 5;
}
.pt { font-size: 16px; font-weight: 600; color: var(--ink); }
.key-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  max-width: 400px;
  margin-top: 12px;
}
.pt-input {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 13px;
}
</style>

<style>
/* 隐藏高德地图自带的默认控件，避免与自定义面板重叠出现“空选项” */
.amap-zoom-controls,
.amap-zoom,
.amap-zoom-in,
.amap-zoom-out,
.amap-control-bar,
.amap-toolbar,
.amap-scalecontrol,
.amap-maptype {
  display: none !important;
}
</style>
