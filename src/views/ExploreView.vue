<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import MapView from '../components/MapView.vue'
import ThreeDPreview from '../components/ThreeDPreview.vue'
import { themedRoutes, allPoi } from '../data/routes'
import { cyclingRouteThrough } from '../utils/amap'
import { formatDistance, formatDuration } from '../utils/mapbox'

let api = null
const activeRouteId = ref(null)
const themedResults = ref({})
const routeGenerating = ref(null)
const routeError = ref('')
const showPreview = ref(false)
const previewTitle = ref('夏季绿荫 · 骑行场景预览')

const durationOptions = [
  { label: '全部', value: 0 },
  { label: '30 分钟内', value: 30 },
  { label: '1 小时内', value: 60 },
  { label: '2 小时内', value: 120 },
  { label: '半天', value: 240 }
]
const durationFilter = ref(0)

const filteredRoutes = computed(() => {
  if (!durationFilter.value) return themedRoutes
  return themedRoutes.filter(r => (r.estMinutes || 0) <= durationFilter.value)
})

const visiblePois = computed(() => {
  if (!durationFilter.value) return allPoi
  const ids = new Set(filteredRoutes.value.map(r => r.id))
  return allPoi.filter(p => ids.has(p.routeId))
})

function render() {
  if (!api) return
  if (activeRouteId.value && themedResults.value[activeRouteId.value]) {
    drawThemedRoute(themedRoutes.find(r => r.id === activeRouteId.value))
  } else {
    drawPois()
  }
}

function onReady(a) {
  api = a
  render()
}

watch(durationFilter, () => {
  if (activeRouteId.value && !filteredRoutes.value.some(r => r.id === activeRouteId.value)) {
    activeRouteId.value = null
  }
  render()
})

function addPoiMarkers() {
  visiblePois.value.forEach(p => {
    const el = document.createElement('div')
    el.style.cssText = 'width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)'
    el.style.background = p.color
    el.textContent = p.cat.slice(0, 1)
    api.addMarker({ lng: p.lng, lat: p.lat, element: el, popupHtml: `<b>${p.name}</b><br/><span style="color:#888;font-size:12px">${p.cat} · ${p.routeName}</span>` })
  })
}

// 只画点位，不画直线连线（真实路线在点击「地图查看」后生成）
function drawPois() {
  if (!api) return
  api.clearOverlays()
  addPoiMarkers()
}

function drawThemedRoute(r) {
  if (!api) return
  api.clearOverlays()
  addPoiMarkers()
  const res = themedResults.value[r.id]
  if (res) api.addPolyline({ id: 'themed-' + r.id, coordinates: res.coordinates, color: r.color, width: 5 })
}

async function selectRoute(r) {
  activeRouteId.value = r.id
  routeError.value = ''
  if (!themedResults.value[r.id]) {
    routeGenerating.value = r.id
    try {
      themedResults.value[r.id] = await cyclingRouteThrough(r.points)
    } catch (err) {
      routeError.value = err.message || String(err)
      routeGenerating.value = null
      return
    }
    routeGenerating.value = null
  }
  drawThemedRoute(r)
  api?.fitBounds(themedResults.value[r.id].coordinates)
}

function openPreview(r) {
  previewTitle.value = `${r.name} · 夏季绿荫预览`
  showPreview.value = true
}

onBeforeUnmount(() => api?.clearOverlays())
</script>

<template>
  <div class="explore">
    <aside class="side">
      <h3 style="margin:0 0 4px">🗺️ 探索骑行路线</h3>
      <p class="muted small" style="margin:0">按骑行时长与兴趣，探索上海特色骑行主题</p>

      <!-- 骑行时长选择 -->
      <section>
        <div class="sec-title">⏱️ 骑行时长</div>
        <div class="row" style="flex-wrap:wrap">
          <button
            v-for="o in durationOptions"
            :key="o.value"
            class="dur-chip"
            :class="{ on: durationFilter === o.value }"
            @click="durationFilter = o.value"
          >{{ o.label }}</button>
        </div>
      </section>

      <!-- 特色路线推荐 -->
      <section>
        <div class="sec-title">✨ 主题路线推荐（{{ filteredRoutes.length }}）</div>
        <div v-for="r in filteredRoutes" :key="r.id" class="route-card" :class="{ active: activeRouteId === r.id }">
          <div class="row" style="justify-content: space-between">
            <div class="row">
              <span style="font-size:26px">{{ r.emoji }}</span>
              <div>
                <b>{{ r.name }}</b>
                <div class="small muted">{{ r.tag }} · {{ r.points.length }} 个点位 · 约 {{ r.estMinutes }} 分钟</div>
              </div>
            </div>
            <span v-if="themedResults[r.id]" class="chip">{{ formatDistance(themedResults[r.id].distance) }} · {{ formatDuration(themedResults[r.id].duration) }}</span>
          </div>
          <p class="small muted" style="margin:8px 0">{{ r.desc }}</p>
          <div class="row">
            <button class="btn btn-sm" :disabled="routeGenerating === r.id" @click="selectRoute(r)">
              {{ routeGenerating === r.id ? '规划中…' : '📍 地图查看' }}
            </button>
            <button class="btn btn-sm btn-primary" @click="openPreview(r)">🎬 3D 场景预览</button>
          </div>
        </div>
        <div v-if="!filteredRoutes.length" class="empty">该时长下暂无匹配路线，换个时长试试</div>
        <div v-if="routeError" class="hint" style="margin-top:8px">{{ routeError }}</div>
      </section>
    </aside>

    <div class="map-side">
      <MapView :center="[121.442, 31.205]" :zoom="13.5" @ready="onReady" />
    </div>

    <ThreeDPreview v-if="showPreview" :title="previewTitle" @close="showPreview = false" />
  </div>
</template>

<style scoped>
.explore { display: flex; height: 100%; }
.side {
  width: 370px;
  flex-shrink: 0;
  overflow-y: auto;
  background: #fff;
  border-right: 1px solid var(--line);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.map-side { flex: 1; position: relative; min-width: 0; }
.sec-title { font-weight: 700; font-size: 15px; margin-bottom: 10px; }
.dur-chip {
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: #fff;
  font-size: 13px;
  color: var(--muted);
  cursor: pointer;
}
.dur-chip.on { background: var(--green); border-color: var(--green); color: #fff; font-weight: 600; }
.route-card {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px;
  margin-bottom: 10px;
  transition: border-color .15s, box-shadow .15s;
}
.route-card.active { border-color: var(--green); box-shadow: 0 0 0 3px var(--green-soft); }

@media (max-width: 860px) {
  .explore { flex-direction: column; }
  .side { width: 100%; max-height: 48%; border-right: none; border-bottom: 1px solid var(--line); }
  .map-side { flex: 1; }
}
</style>
