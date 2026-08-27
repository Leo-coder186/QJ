<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { settings, saveSettings } from './composables/useSettings'
import AssistantWidget from './components/AssistantWidget.vue'

const route = useRoute()
const showSettings = ref(false)
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="brand"><span class="logo">🚴</span> 骑迹</div>
      <nav class="nav">
        <router-link to="/explore">🗺️ 探索路线</router-link>
        <router-link to="/plan">🧭 路线规划</router-link>
        <router-link to="/stories">📖 时空故事</router-link>
        <router-link to="/photo">📸 卡通合影</router-link>
        <router-link to="/profile">👤 我的</router-link>
      </nav>
      <button class="icon-btn" title="设置" @click="showSettings = true">⚙️</button>
    </header>

    <main class="page">
      <router-view />
    </main>

    <!-- 全局骑行助手：首页与所有页面随时可用 -->
    <AssistantWidget />

    <!-- 设置弹窗 -->
    <div v-if="showSettings" class="modal-mask" @click.self="showSettings = false">
      <div class="modal">
        <div class="row" style="justify-content: space-between">
          <h3 style="margin:0">⚙️ 设置</h3>
          <button class="icon-btn" @click="showSettings = false">✕</button>
        </div>
        <div class="field mt12">
          <label>Mapbox Token（地图引擎之一）</label>
          <input v-model="settings.mapboxToken" placeholder="pk.eyJ1Ijoi..." />
        </div>
        <div class="field">
          <label>高德 Web端(JS API) Key（地图引擎之一，推荐）</label>
          <input v-model="settings.amapKey" placeholder="高德 JS API key" />
        </div>
        <div class="field">
          <label>DeepSeek API Key（助手选填，留空用 mock）</label>
          <input v-model="settings.deepseekKey" placeholder="sk-..." />
        </div>
        <button class="btn btn-primary btn-block" @click="saveSettings(); showSettings = false">保存</button>
        <p class="small muted mt8">保存后地图/助手会自动生效；也可在「我的」页修改。</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, .45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}
.modal {
  background: #fff;
  border-radius: 16px;
  padding: 20px;
  width: 100%;
  max-width: 420px;
  box-shadow: var(--shadow-lg);
}
</style>
