<script setup>
import { reactive, ref, watch, onBeforeUnmount } from 'vue'
import MapView from '../components/MapView.vue'
import PlaceInput from '../components/PlaceInput.vue'
import { allPoi } from '../data/routes'
import { lookupLocalPlace } from '../data/places'
import { geocode, cyclingRoute } from '../utils/amap'
import { formatDistance, formatDuration, pointToSegmentDistance, haversine } from '../utils/mapbox'

let api = null
const loadingPlan = ref(false)
const planError = ref('')
const planResult = ref(null)
const startLoc = ref(null)
const endLoc = ref(null)
const form = reactive({ start: '', end: '' })

watch(() => form.start, v => { if (startLoc.value && startLoc.value.name !== v) startLoc.value = null })
watch(() => form.end, v => { if (endLoc.value && endLoc.value.name !== v) endLoc.value = null })

function onStartSelect(loc) { startLoc.value = loc }
function onEndSelect(loc) { endLoc.value = loc }

function onReady(a) {
  api = a
  if (planResult.value) drawPlan()
  else drawPois()
}

function addPoiMarkers() {
  allPoi.forEach(p => {
    const el = document.createElement('div')
    el.style.cssText = 'width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)'
    el.style.background = p.color
    el.textContent = p.cat.slice(0, 1)
    api.addMarker({ lng: p.lng, lat: p.lat, element: el, popupHtml: `<b>${p.name}</b><br/><span style="color:#888;font-size:12px">${p.cat} · ${p.routeName}</span>` })
  })
}

function drawPois() {
  if (!api) return
  api.clearOverlays()
  addPoiMarkers()
}

async function resolveEndpoint(query) {
  const local = lookupLocalPlace(query)
  if (local) return { name: local.name, lng: local.lng, lat: local.lat }
  const [g] = await geocode(query)
  return g || null
}

async function runPlan() {
  planError.value = ''
  if (!form.start.trim() || !form.end.trim()) {
    planError.value = '请先填写起点和终点'
    return
  }
  loadingPlan.value = true
  try {
    const s = startLoc.value || await resolveEndpoint(form.start)
    const e = endLoc.value || await resolveEndpoint(form.end)
    if (!s || !e) throw new Error('地点解析失败，请换一个更具体的地址')
    const dist = haversine(s, e)
    if (dist > 500000) throw new Error('起终点相距超过 500 公里（超出骑行路线支持范围），请检查输入的地名是否准确')
    const route = await cyclingRoute([s, e])
    planResult.value = {
      ...route,
      startName: s.name,
      endName: e.name,
      start: s,
      end: e,
      nearby: nearbyPoi(route.coordinates)
    }
    drawPlan()
    api?.fitBounds(route.coordinates)
  } catch (err) {
    planError.value = err.message || String(err)
  } finally {
    loadingPlan.value = false
  }
}

function drawPlan() {
  if (!api || !planResult.value) return
  drawPois()
  const r = planResult.value
  api.addPolyline({ id: 'plan-line', coordinates: r.coordinates, color: '#16a34a', width: 5 })
  api.addCircle({ id: 'plan-start', lng: r.start.lng, lat: r.start.lat, radius: 8, color: '#16a34a' })
  api.addCircle({ id: 'plan-end', lng: r.end.lng, lat: r.end.lat, radius: 8, color: '#ef4444' })
}

function nearbyPoi(coords) {
  const segs = []
  for (let i = 0; i < coords.length - 1; i++) segs.push([coords[i], coords[i + 1]])
  const near = []
  for (const p of allPoi) {
    let min = Infinity
    for (const [a, b] of segs) min = Math.min(min, pointToSegmentDistance(p, a, b))
    if (min < 450) near.push({ ...p, dist: min })
  }
  return near.sort((a, b) => a.dist - b.dist)
}

function intensity(dist) {
  if (dist > 15000) return { label: '高强度', emoji: '💪' }
  if (dist > 8000) return { label: '中等强度', emoji: '🚴' }
  return { label: '轻松骑行', emoji: '🌿' }
}

function fillExample() {
  form.start = '武康大楼'
  form.end = '徐家汇天主教堂'
}

onBeforeUnmount(() => api?.clearOverlays())
</script>

<template>
  <div class="plan">
    <aside class="side">
      <h3 style="margin:0 0 4px">🧭 路线规划</h3>
      <p class="muted small" style="margin:0">输入起终点，规划最优骑行路线</p>

      <div class="field mt16">
        <label>起点</label>
        <PlaceInput v-model="form.start" placeholder="输入起点，如：武康大楼" @select="onStartSelect" />
      </div>
      <div class="field">
        <label>终点</label>
        <PlaceInput v-model="form.end" placeholder="输入终点，如：徐家汇天主教堂" @select="onEndSelect" />
      </div>

      <div class="row">
        <button class="btn btn-primary grow" :disabled="loadingPlan" @click="runPlan">
          {{ loadingPlan ? '规划中…' : '规划路线' }}
        </button>
        <button class="btn" @click="fillExample">示例</button>
      </div>
      <div v-if="planError" class="hint mt8">{{ planError }}</div>

      <div v-if="planResult" class="plan-result mt12">
        <div class="row" style="justify-content: space-between">
          <b>✅ 路线规划完成</b>
          <span class="chip">{{ intensity(planResult.distance).emoji }} {{ intensity(planResult.distance).label }}</span>
        </div>
        <div class="stats">
          <div class="stat"><div class="v">{{ formatDistance(planResult.distance) }}</div><div class="k">距离</div></div>
          <div class="stat"><div class="v">{{ formatDuration(planResult.duration) }}</div><div class="k">用时</div></div>
          <div class="stat"><div class="v">{{ planResult.nearby.length }}</div><div class="k">沿途亮点</div></div>
        </div>
        <div v-if="planResult.nearby.length" class="mt8">
          <div class="small muted">沿途可能经过：</div>
          <div class="row" style="flex-wrap:wrap; gap:6px; margin-top:4px">
            <span v-for="p in planResult.nearby.slice(0, 6)" :key="p.id" class="tag">{{ p.name }}</span>
          </div>
        </div>
      </div>
    </aside>

    <div class="map-side">
      <MapView :center="[121.442, 31.205]" :zoom="13.5" @ready="onReady" />
    </div>
  </div>
</template>

<style scoped>
.plan { display: flex; height: 100%; }
.side {
  width: 370px;
  flex-shrink: 0;
  overflow-y: auto;
  background: #fff;
  border-right: 1px solid var(--line);
  padding: 16px;
}
.map-side { flex: 1; position: relative; min-width: 0; }
.plan-result { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 12px; }
.stats { display: flex; gap: 8px; margin-top: 10px; }
.stat { flex: 1; background: #fff; border-radius: 10px; padding: 8px; text-align: center; }
.stat .v { font-weight: 800; font-size: 15px; color: var(--green-dark); }
.stat .k { font-size: 11px; color: var(--muted); }

@media (max-width: 860px) {
  .plan { flex-direction: column; }
  .side { width: 100%; max-height: 46%; border-right: none; border-bottom: 1px solid var(--line); }
  .map-side { flex: 1; }
}
</style>
