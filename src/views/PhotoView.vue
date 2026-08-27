<script setup>
import { ref, computed } from 'vue'

const mascots = ['🚴', '🐰', '🐻', '🦊', '🐱', '🦉']
const mascot = ref('🚴')
const bgImage = ref(null)
const bgType = ref('sample') // 'sample' | 'upload'
const pos = ref({ x: 50, y: 55 })
const scale = ref(72)
const result = ref(null)
const stage = ref(null)
const fileInput = ref(null)
let dragging = false

const stageStyle = computed(() => ({
  background: bgType === 'upload' && bgImage.value
    ? `url(${bgImage.value}) center/cover no-repeat`
    : 'linear-gradient(160deg,#bfe8ff 0%,#d8f5d0 45%,#8fce7f 100%)'
}))

function pickMascot(m) { mascot.value = m }

function onFile(e) {
  const f = e.target.files?.[0]
  if (!f) return
  const reader = new FileReader()
  reader.onload = () => {
    bgImage.value = reader.result
    bgType.value = 'upload'
  }
  reader.readAsDataURL(f)
}

function useSample() {
  bgType.value = 'sample'
  bgImage.value = null
}

function onDown(e) {
  dragging = true
  stage.value?.setPointerCapture?.(e.pointerId)
}
function onMove(e) {
  if (!dragging || !stage.value) return
  const rect = stage.value.getBoundingClientRect()
  pos.value = {
    x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
    y: Math.max(0, Math.min(rect.height, e.clientY - rect.top))
  }
}
function onUp() { dragging = false }

function shoot() {
  if (!stage.value) return
  const w = stage.value.clientWidth
  const h = stage.value.clientHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  // 背景
  if (bgType === 'upload' && bgImage.value) {
    const img = new Image()
    img.onload = () => composite(ctx, canvas, img)
    img.src = bgImage.value
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#bfe8ff')
    g.addColorStop(0.45, '#d8f5d0')
    g.addColorStop(1, '#8fce7f')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    composite(ctx, canvas, null)
  }
}

function composite(ctx, canvas, img) {
  if (img) {
    // cover 裁剪
    const cw = canvas.width, ch = canvas.height
    const ir = img.width / img.height, cr = cw / ch
    let sw, sh, sx, sy
    if (ir > cr) { sh = img.height; sw = sh * cr; sx = (img.width - sw) / 2; sy = 0 }
    else { sw = img.width; sh = sw / cr; sx = 0; sy = (img.height - sh) / 2 }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch)
  }
  ctx.font = `${scale.value}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(mascot.value, pos.value.x, pos.value.y)
  result.value = canvas.toDataURL('image/png')
}

function save() {
  if (!result.value) return
  const a = document.createElement('a')
  a.href = result.value
  a.download = '骑迹合影.png'
  a.click()
}

async function share() {
  if (!result.value) return
  try {
    const blob = await (await fetch(result.value)).blob()
    const file = new File([blob], '骑迹合影.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: '骑迹合影' })
      return
    }
    if (navigator.share) {
      await navigator.share({ title: '骑迹合影', text: '我在「骑迹」与卡通形象合影啦！🚴' })
      return
    }
    save()
  } catch {
    /* 用户取消或浏览器不支持，忽略 */
  }
}
</script>

<template>
  <div class="photo-page">
    <div class="panel">
      <h3 style="margin:0 0 4px">📸 卡通形象合影</h3>
      <p class="muted small" style="margin:0">与文化地标卡通形象互动合影（2D 叠加版，MVP）</p>

      <div class="mt16">
        <div class="sec-title">1️⃣ 选择背景</div>
        <div class="row">
          <button class="btn" :class="{ 'btn-primary': bgType === 'sample' }" @click="useSample">🖼️ 示例背景</button>
          <button class="btn" @click="fileInput.click()">📤 上传照片</button>
          <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="onFile" />
        </div>
      </div>

      <div class="mt16">
        <div class="sec-title">2️⃣ 选择卡通形象</div>
        <div class="row" style="flex-wrap:wrap">
          <button v-for="m in mascots" :key="m" class="mascot" :class="{ on: mascot === m }" @click="pickMascot(m)">{{ m }}</button>
        </div>
      </div>

      <div class="mt16">
        <div class="sec-title">3️⃣ 拖动形象、调整大小，然后拍照</div>
        <div class="field">
          <label>形象大小</label>
          <input type="range" min="30" max="180" v-model.number="scale" />
        </div>
        <div ref="stage" class="stage" :style="stageStyle"
             @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointerleave="onUp">
          <span v-if="bgType === 'sample'" class="sample-trees">🌳🌳🌳</span>
          <span class="mascot-el" :style="{ left: pos.x + 'px', top: pos.y + 'px', fontSize: scale + 'px' }">{{ mascot }}</span>
        </div>
      </div>

      <div class="row mt16">
        <button class="btn btn-primary grow" @click="shoot">📷 拍照合成</button>
        <button class="btn" :disabled="!result" @click="save">💾 保存</button>
        <button class="btn" :disabled="!result" @click="share">🔗 分享</button>
      </div>

      <div v-if="result" class="mt16">
        <div class="sec-title">✅ 合成结果</div>
        <img :src="result" class="result-img" alt="合影结果" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.photo-page { height: 100%; overflow-y: auto; padding: 20px; }
.panel { max-width: 720px; margin: 0 auto; }
.sec-title { font-weight: 700; font-size: 14px; margin-bottom: 8px; }
.mascot {
  width: 52px; height: 52px;
  font-size: 26px;
  border: 2px solid var(--line);
  background: #fff;
  border-radius: 12px;
  transition: border-color .15s, transform .1s;
}
.mascot:hover { transform: scale(1.06); }
.mascot.on { border-color: var(--green); background: var(--green-soft); }
.stage {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 14px;
  overflow: hidden;
  touch-action: none;
  border: 2px dashed var(--line);
}
.sample-trees {
  position: absolute;
  bottom: 6%;
  left: 6%;
  font-size: 40px;
  opacity: .6;
  letter-spacing: 10px;
}
.mascot-el {
  position: absolute;
  transform: translate(-50%, -50%);
  cursor: grab;
  user-select: none;
  filter: drop-shadow(0 4px 6px rgba(0,0,0,.3));
}
.mascot-el:active { cursor: grabbing; }
.result-img { width: 100%; border-radius: 12px; box-shadow: var(--shadow); }
</style>
