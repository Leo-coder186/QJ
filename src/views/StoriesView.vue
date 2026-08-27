<script setup>
import { ref, onBeforeUnmount } from 'vue'
import MapView from '../components/MapView.vue'
import { stories } from '../data/stories'
import { haversine } from '../utils/mapbox'
import { speak, stopSpeak } from '../utils/speech'

let api = null
const active = ref(null)
const playing = ref(false)
const autoTrigger = ref(false)
const myPos = ref(null)
const nearestDist = ref(null)
let watchId = null

function onReady(a) {
  api = a
  drawMarkers()
}

function drawMarkers() {
  if (!api) return
  api.clearOverlays()
  stories.forEach(s => {
    const el = document.createElement('div')
    el.style.cssText = 'width:32px;height:32px;border-radius:50% 50% 50% 4px;display:flex;align-items:center;justify-content:center;font-size:17px;background:#fff;border:2px solid #16a34a;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer'
    el.textContent = s.emoji
    el.onclick = () => trigger(s)
    api.addMarker({ lng: s.lng, lat: s.lat, element: el, popupHtml: `<b>${s.name}</b><br/><span style="color:#888;font-size:12px">${s.cat}</span>` })
  })
}

function trigger(s) {
  active.value = s
  api?.flyTo([s.lng, s.lat], 15)
  play()
}

function play() {
  if (!active.value) return
  speak(active.value.text, { onend: () => (playing.value = false) })
  playing.value = true
}

function pause() {
  stopSpeak()
  playing.value = false
}

function toggleAuto() {
  if (autoTrigger.value) startWatch()
  else stopWatch()
}

function startWatch() {
  if (!navigator.geolocation) {
    alert('浏览器不支持定位')
    autoTrigger.value = false
    return
  }
  watchId = navigator.geolocation.watchPosition(
    pos => {
      myPos.value = { lng: pos.coords.longitude, lat: pos.coords.latitude }
      const nearest = stories
        .map(s => ({ s, d: haversine(myPos.value, s) }))
        .sort((a, b) => a.d - b.d)[0]
      nearestDist.value = nearest.d
      if (nearest.d < 250 && active.value?.id !== nearest.s.id) trigger(nearest.s)
    },
    () => {},
    { enableHighAccuracy: true }
  )
}

function stopWatch() {
  if (watchId != null) {
    navigator.geolocation?.clearWatch(watchId)
    watchId = null
  }
  myPos.value = null
  nearestDist.value = null
}

onBeforeUnmount(() => {
  stopSpeak()
  stopWatch()
  api?.clearOverlays()
})
</script>

<template>
  <div class="stories">
    <aside class="side">
      <h3 style="margin:0 0 4px">📖 时空故事库</h3>
      <p class="muted small" style="margin:0">骑行经过文化地标，自动触发语音讲解</p>

      <label class="row auto-toggle mt12">
        <input type="checkbox" v-model="autoTrigger" @change="toggleAuto" />
        <span>使用我的真实位置自动触发</span>
      </label>
      <div v-if="autoTrigger" class="hint small" style="margin-top:6px">
        {{ myPos ? `已定位，最近点位 ${Math.round(nearestDist ?? 0)} 米` : '正在获取位置…' }}（进入点位 250 米内自动播放）
      </div>

      <div v-for="s in stories" :key="s.id" class="story-card" :class="{ active: active?.id === s.id }">
        <div class="row" style="justify-content: space-between">
          <div class="row">
            <span style="font-size:24px">{{ s.emoji }}</span>
            <div>
              <b>{{ s.name }}</b>
              <div class="small muted">{{ s.cat }}</div>
            </div>
          </div>
          <button class="btn btn-sm" @click="trigger(s)">▶ 模拟经过</button>
        </div>
      </div>
    </aside>

    <div class="map-side">
      <MapView :center="[121.443, 31.206]" :zoom="13.5" @ready="onReady" />

      <!-- 播放器 -->
      <div v-if="active" class="player card">
        <div class="row" style="justify-content: space-between">
          <div class="row">
            <span style="font-size:22px">{{ active.emoji }}</span>
            <div>
              <b>{{ active.name }}</b>
              <div class="small muted">{{ active.cat }} · LBS 触发</div>
            </div>
          </div>
          <button class="icon-btn" @click="active = null; pause()">✕</button>
        </div>
        <p class="story-text">{{ active.text }}</p>
        <div class="row">
          <button class="btn btn-primary" @click="playing ? pause() : play()">
            {{ playing ? '⏸ 暂停' : '🔊 播放语音' }}
          </button>
          <button class="btn" @click="pause()">⏹ 停止</button>
          <span class="small muted grow" style="text-align:right">文字 + 语音同步</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stories { display: flex; height: 100%; }
.side {
  width: 360px;
  flex-shrink: 0;
  overflow-y: auto;
  background: #fff;
  border-right: 1px solid var(--line);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.map-side { flex: 1; position: relative; min-width: 0; }
.auto-toggle { font-size: 13px; cursor: pointer; }
.story-card {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px;
  transition: border-color .15s;
}
.story-card.active { border-color: var(--green); background: #f0fdf4; }
.player {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 16px;
  max-width: 460px;
}
.story-text { font-size: 13px; line-height: 1.7; color: #374151; margin: 10px 0; max-height: 120px; overflow-y: auto; }

@media (max-width: 860px) {
  .stories { flex-direction: column; }
  .side { width: 100%; max-height: 44%; border-right: none; border-bottom: 1px solid var(--line); }
  .map-side { flex: 1; }
}
</style>
