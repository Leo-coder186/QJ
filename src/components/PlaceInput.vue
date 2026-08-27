<script setup>
import { ref } from 'vue'
import { inputTips } from '../utils/amap'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'select'])

const tips = ref([])
const open = ref(false)
const activeIdx = ref(-1)
let timer = null

function onInput(e) {
  const v = e.target.value
  emit('update:modelValue', v)
  clearTimeout(timer)
  if (!v || !v.trim()) {
    tips.value = []
    open.value = false
    return
  }
  timer = setTimeout(async () => {
    try {
      tips.value = await inputTips(v.trim())
      open.value = tips.value.length > 0
      activeIdx.value = -1
    } catch {
      tips.value = []
      open.value = false
    }
  }, 300)
}

function choose(t) {
  emit('update:modelValue', t.name)
  emit('select', { name: t.name, lng: t.lng, lat: t.lat })
  open.value = false
  tips.value = []
}

function onKey(e) {
  if (!open.value || !tips.value.length) return
  if (e.key === 'ArrowDown') {
    activeIdx.value = (activeIdx.value + 1) % tips.value.length
    e.preventDefault()
  } else if (e.key === 'ArrowUp') {
    activeIdx.value = (activeIdx.value - 1 + tips.value.length) % tips.value.length
    e.preventDefault()
  } else if (e.key === 'Enter') {
    if (activeIdx.value >= 0) choose(tips.value[activeIdx.value])
    e.preventDefault()
  } else if (e.key === 'Escape') {
    open.value = false
  }
}

function onFocus() {
  if (tips.value.length) open.value = true
}

function onBlur() {
  setTimeout(() => { open.value = false }, 150)
}
</script>

<template>
  <div class="place-input">
    <input
      :value="modelValue"
      :placeholder="placeholder"
      autocomplete="off"
      @input="onInput"
      @keydown="onKey"
      @focus="onFocus"
      @blur="onBlur"
    />
    <ul v-if="open && tips.length" class="tips">
      <li v-for="(t, i) in tips" :key="t.name + i" :class="{ active: i === activeIdx }" @mousedown.prevent @click="choose(t)">
        <div class="t-name">{{ t.name }}</div>
        <div class="t-dist">{{ t.district }}{{ t.address && t.address !== t.district ? ' · ' + t.address : '' }}</div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.place-input { position: relative; }
.place-input input {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 14px;
  background: #fff;
}
.place-input input:focus { outline: 2px solid var(--green-soft); border-color: var(--green); }
.tips {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 10px;
  box-shadow: var(--shadow-lg);
  max-height: 260px;
  overflow-y: auto;
  z-index: 200;
}
.tips li {
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
}
.tips li:last-child { border-bottom: none; }
.tips li.active, .tips li:hover { background: var(--green-soft); }
.t-name { font-size: 14px; font-weight: 600; color: var(--ink); }
.t-dist { font-size: 12px; color: var(--muted); margin-top: 2px; }
</style>
