<script setup>
import { ref, watch } from 'vue'
import { settings, saveSettings } from '../composables/useSettings'
import { interestOptions } from '../data/routes'

const avatars = ['🚴', '🚴‍♀️', '🧢', '🐼', '🐯', '🦁', '🐸', '🦄']
const prefs = ref(readPrefs())
const saved = ref(false)

function readPrefs() {
  try { return JSON.parse(localStorage.getItem('qiji_prefs') || '[]') } catch { return [] }
}

function persist() {
  saveSettings()
  try { localStorage.setItem('qiji_prefs', JSON.stringify(prefs.value)) } catch {}
  saved.value = true
  setTimeout(() => (saved.value = false), 1500)
}

watch(() => settings.nickname, () => persist())
</script>

<template>
  <div class="profile-page">
    <div class="panel">
      <h3 style="margin:0 0 4px">👤 我的</h3>
      <p class="muted small" style="margin:0">用户基础信息与设置（存于浏览器本地）</p>

      <section class="card mt16">
        <div class="sec-title">基础信息</div>
        <div class="field">
          <label>头像</label>
          <div class="row" style="flex-wrap:wrap">
            <button v-for="a in avatars" :key="a" class="avatar" :class="{ on: settings.avatar === a }" @click="settings.avatar = a; persist()">{{ a }}</button>
          </div>
        </div>
        <div class="field">
          <label>昵称</label>
          <input v-model="settings.nickname" placeholder="你的昵称" @change="persist()" />
        </div>
      </section>

      <section class="card mt16">
        <div class="sec-title">骑行偏好</div>
        <div class="row" style="flex-wrap:wrap">
          <label v-for="o in interestOptions" :key="o.value" class="interest" :class="{ on: prefs.includes(o.value) }">
            <input type="checkbox" :value="o.value" v-model="prefs" style="display:none" @change="persist()" />
            {{ o.emoji }} {{ o.label }}
          </label>
        </div>
      </section>

      <section class="card mt16">
        <div class="sec-title">⚙️ 密钥设置</div>
        <div class="field">
          <label>Mapbox Token（地图引擎之一）</label>
          <input v-model="settings.mapboxToken" placeholder="pk.eyJ1Ijoi..." />
        </div>
        <div class="field">
          <label>高德 Web端(JS API) Key（地图引擎之一，推荐）</label>
          <input v-model="settings.amapKey" placeholder="高德 JS API key" />
        </div>
        <div class="field">
          <label>DeepSeek API Key（助手，留空则用本地演示回复）</label>
          <input v-model="settings.deepseekKey" placeholder="sk-..." />
        </div>
        <button class="btn btn-primary" @click="persist">保存设置</button>
        <span v-if="saved" class="small" style="color:var(--green-dark); margin-left:8px">✅ 已保存</span>
      </section>

      <section class="card mt16">
        <div class="sec-title">❤️ 我的收藏路线</div>
        <div class="empty">暂无收藏（MVP 演示）</div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.profile-page { height: 100%; overflow-y: auto; padding: 20px; }
.panel { max-width: 640px; margin: 0 auto; }
.sec-title { font-weight: 700; font-size: 14px; margin-bottom: 10px; }
.avatar {
  width: 46px; height: 46px;
  font-size: 24px;
  border: 2px solid var(--line);
  background: #fff;
  border-radius: 12px;
}
.avatar.on { border-color: var(--green); background: var(--green-soft); }
.interest {
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  font-size: 13px;
  cursor: pointer;
  user-select: none;
}
.interest.on { background: var(--green-soft); border-color: var(--green); color: var(--green-dark); font-weight: 600; }
</style>
