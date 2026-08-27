<script setup>
import { ref, onBeforeUnmount } from 'vue'

const props = defineProps({
  title: { type: String, default: '夏季绿荫 · 骑行场景预览' }
})
const emit = defineEmits(['close'])

const mode = ref('day') // 'day' | 'night'
const status = ref('placeholder') // 'placeholder' | 'loading' | 'ready' | 'error'
const modelUrl = ref('')
const errorMsg = ref('')
const container = ref(null)
let viewer = null

const trees = [
  { left: '4%', size: 90 }, { left: '12%', size: 120 }, { left: '22%', size: 70 },
  { left: '58%', size: 110 }, { left: '70%', size: 80 }, { left: '82%', size: 130 },
  { left: '92%', size: 90 }
]

async function loadModel() {
  const url = modelUrl.value.trim()
  if (!url) return
  status.value = 'loading'
  errorMsg.value = ''
  try {
    const mod = await import('@mkkellogg/gaussian-splats-3d')
    const G = mod.default || mod
    if (viewer) {
      try { viewer.dispose() } catch {}
      viewer = null
    }
    if (container.value) container.value.innerHTML = ''
    viewer = new G.Viewer({
      rootElement: container.value,
      cameraUp: [0, -1, 0],
      initialCameraPosition: [0, 1.5, 6],
      initialCameraLookAt: [0, 0, 0]
    })
    await viewer.addSplatScene(url, {
      splatAlphaRemovalThreshold: 5,
      showLoadingUI: true,
      progressiveLoad: false
    })
    viewer.start()
    status.value = 'ready'
  } catch (e) {
    console.error(e)
    status.value = 'error'
    errorMsg.value = e?.message || String(e)
  }
}

function reset() {
  modelUrl.value = ''
  status.value = 'placeholder'
  errorMsg.value = ''
  if (container.value) container.value.innerHTML = ''
}

onBeforeUnmount(() => {
  try { viewer?.dispose() } catch {}
  viewer = null
})
</script>

<template>
  <div class="d3-overlay">
    <div class="d3-head">
      <div class="d3-title">🎬 {{ title }}</div>
      <div class="row">
        <div class="switch">
          <button :class="{ on: mode === 'day' }" @click="mode = 'day'">☀️ 白天</button>
          <button :class="{ on: mode === 'night' }" @click="mode = 'night'">🌙 夜晚</button>
        </div>
        <button class="icon-btn" @click="emit('close')">✕</button>
      </div>
    </div>

    <div class="d3-body" :class="mode">
      <!-- 占位场景：夏季绿荫 -->
      <div v-if="status !== 'ready'" class="scene">
        <div class="sky-obj sun" v-if="mode === 'day'">☀️</div>
        <div class="sky-obj moon" v-else>🌙</div>
        <div class="stars" v-if="mode === 'night'">
          <i v-for="n in 14" :key="n" :style="{ left: (n * 7) % 100 + '%', top: (n * 23) % 40 + '%' }">✦</i>
        </div>
        <div class="canopy">
          <span v-for="(t, i) in trees" :key="i" class="tree" :style="{ left: t.left, fontSize: t.size + 'px' }">🌳</span>
        </div>
        <div class="ground">
          <div class="road"></div>
        </div>
        <div class="lamps" v-if="mode === 'night'">
          <i v-for="n in 5" :key="n" :style="{ left: (8 + n * 18) + '%' }"></i>
        </div>
        <div class="scene-tag">{{ mode === 'day' ? '☀️ 白天 · 绿荫模式' : '🌙 夜晚 · 夜灯模式' }}</div>
        <div v-if="status === 'loading'" class="load-hint">⏳ 正在加载 3D 高斯泼溅模型…</div>
        <div v-if="status === 'error'" class="load-hint err">❌ 加载失败：{{ errorMsg }}</div>
        <div v-if="status === 'placeholder'" class="load-hint soft">当前为占位场景，可粘贴真实 .splat 模型地址体验 3D 高斯泼溅渲染</div>
      </div>

      <!-- 真实 3DGS 渲染容器 -->
      <div v-show="status === 'ready'" ref="container" class="splat-container"></div>
    </div>

    <div class="d3-foot">
      <input v-model="modelUrl" placeholder="粘贴 .splat / .ply 模型 URL（可选）" class="url-input" />
      <button class="btn btn-sm" :disabled="!modelUrl.trim()" @click="loadModel">加载模型</button>
      <button class="btn btn-sm" @click="reset">还原占位</button>
      <span class="small muted" style="margin-left:auto">3D 高斯泼溅 · 白天/夜晚切换</span>
    </div>
  </div>
</template>

<style scoped>
.d3-overlay {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: #0b1220;
  display: flex;
  flex-direction: column;
}
.d3-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  color: #fff;
  background: rgba(11, 18, 32, .9);
}
.d3-title { font-weight: 700; font-size: 16px; }
.switch { display: flex; gap: 6px; }
.switch button {
  border: 1px solid rgba(255,255,255,.25);
  background: transparent;
  color: #cbd5e1;
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13px;
}
.switch button.on { background: var(--green); border-color: var(--green); color: #fff; }

.d3-body { position: relative; flex: 1; overflow: hidden; }

/* 占位场景 */
.scene { position: absolute; inset: 0; overflow: hidden; transition: background 1s; }
.d3-body.day .scene { background: linear-gradient(#86cdf0, #d6f1ff 55%, #a8dca0); }
.d3-body.night .scene { background: linear-gradient(#071631, #14306a 55%, #0d2b1f); }
.sky-obj { position: absolute; top: 8%; right: 12%; font-size: 90px; filter: drop-shadow(0 0 24px rgba(255,220,120,.7)); }
.stars i { position: absolute; color: #fff; opacity: .8; font-size: 12px; }
.canopy { position: absolute; top: 22%; left: 0; right: 0; height: 40%; }
.tree { position: absolute; bottom: 0; filter: drop-shadow(0 6px 8px rgba(0,0,0,.25)); transition: filter 1s; }
.d3-body.night .tree { filter: brightness(.5) drop-shadow(0 6px 8px rgba(0,0,0,.5)); }
.ground { position: absolute; left: 0; right: 0; bottom: 0; height: 42%; background: linear-gradient(#b9e6a8, #8fce7f); }
.d3-body.night .ground { background: linear-gradient(#14312a, #0a1f18); }
.road {
  position: absolute;
  left: 15%;
  right: 15%;
  bottom: 0;
  height: 60%;
  background: linear-gradient(#e9e9e9, #c8c8c8);
  transform: perspective(420px) rotateX(42deg);
  transform-origin: bottom;
}
.d3-body.night .road { background: linear-gradient(#3a4250, #232a36); }
.lamps i {
  position: absolute;
  bottom: 34%;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ffd977;
  box-shadow: 0 0 18px 6px rgba(255, 210, 100, .8);
}
.scene-tag {
  position: absolute;
  top: 16px;
  left: 16px;
  color: #fff;
  font-weight: 700;
  background: rgba(0,0,0,.35);
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 13px;
}
.load-hint {
  position: absolute;
  left: 50%;
  bottom: 12%;
  transform: translateX(-50%);
  color: #fff;
  background: rgba(0,0,0,.5);
  padding: 8px 14px;
  border-radius: 10px;
  font-size: 13px;
  white-space: nowrap;
}
.load-hint.err { background: rgba(185, 28, 28, .8); }
.load-hint.soft { background: rgba(0,0,0,.4); }

.splat-container { position: absolute; inset: 0; }
.d3-body.night .splat-container { filter: brightness(.5) saturate(.75) hue-rotate(185deg); }

.d3-foot {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 16px;
  background: rgba(11, 18, 32, .95);
  color: #fff;
  flex-wrap: wrap;
}
.url-input {
  flex: 1;
  min-width: 220px;
  border: 1px solid rgba(255,255,255,.2);
  background: rgba(255,255,255,.08);
  color: #fff;
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
}
.url-input::placeholder { color: #94a3b8; }
</style>
