<script setup>
import { ref, computed, nextTick } from 'vue'
import { settings } from '../composables/useSettings'
import { chatDeepSeek } from '../utils/llm'
import { quickQuestions, mockReply } from '../data/assistant'

const open = ref(false)
const messages = ref([
  { role: 'assistant', content: '你好，我是骑迹骑行助手 🚴 骑行安全、技巧、路线、装备的问题都可以问我。' }
])
const input = ref('')
const typing = ref(false)
const listEl = ref(null)

const useReal = computed(() => !!settings.deepseekKey.trim())

function scrollBottom() {
  nextTick(() => {
    listEl.value?.scrollTo({ top: listEl.value.scrollHeight, behavior: 'smooth' })
  })
}

async function send(text) {
  const q = (text ?? input.value).trim()
  if (!q || typing.value) return
  input.value = ''
  messages.value.push({ role: 'user', content: q })
  scrollBottom()
  typing.value = true
  let answer = ''
  if (useReal.value) {
    try {
      const history = messages.value.slice(-8).map(m => ({ role: m.role, content: m.content }))
      answer = await chatDeepSeek(settings.deepseekKey.trim(), history)
    } catch (e) {
      answer = `⚠️ 调用失败：${e.message}。已切换为本地演示回复。\n\n${mockReply(q)}`
    }
  } else {
    await new Promise(r => setTimeout(r, 500))
    answer = mockReply(q)
  }
  messages.value.push({ role: 'assistant', content: answer })
  typing.value = false
  scrollBottom()
}
</script>

<template>
  <button v-if="!open" class="fab" title="骑行助手" @click="open = true">🤖</button>

  <div v-if="open" class="widget">
    <div class="w-head">
      <div class="row">
        <span style="font-size:22px">🤖</span>
        <div>
          <b>骑行助手</b>
          <div class="small muted">{{ useReal ? '已连接 DeepSeek · 实时问答' : '本地演示回复（未配置 Key）' }}</div>
        </div>
      </div>
      <button class="icon-btn" @click="open = false">✕</button>
    </div>

    <div ref="listEl" class="w-list">
      <div v-for="(m, i) in messages" :key="i" class="msg" :class="m.role">
        <div class="bubble">{{ m.content }}</div>
      </div>
      <div v-if="typing" class="msg assistant">
        <div class="bubble typing">正在思考<span>…</span></div>
      </div>
    </div>

    <div class="w-quick">
      <button v-for="q in quickQuestions" :key="q" class="chip-btn" @click="send(q)">{{ q }}</button>
    </div>

    <div class="w-input">
      <input v-model="input" class="chat-input" placeholder="问我骑行问题…" @keyup.enter="send()" />
      <button class="btn btn-primary btn-sm" :disabled="!input.trim() || typing" @click="send()">发送</button>
    </div>
  </div>
</template>

<style scoped>
.fab {
  position: fixed;
  right: 20px;
  bottom: 20px;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: none;
  background: var(--green);
  color: #fff;
  font-size: 26px;
  box-shadow: 0 6px 20px rgba(22, 163, 74, 0.45);
  cursor: pointer;
  z-index: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.1s;
}
.fab:hover { background: var(--green-dark); transform: scale(1.05); }
.widget {
  position: fixed;
  right: 20px;
  bottom: 88px;
  width: 360px;
  max-width: calc(100vw - 32px);
  height: 520px;
  max-height: calc(100vh - 120px);
  background: #fff;
  border-radius: 16px;
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 800;
}
.w-head {
  padding: 14px 16px;
  border-bottom: 1px solid var(--line);
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.w-list { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.msg { display: flex; }
.msg.user { justify-content: flex-end; }
.bubble {
  max-width: 80%;
  padding: 9px 12px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.55;
  white-space: pre-wrap;
}
.msg.assistant .bubble { background: #f3f4f6; border-bottom-left-radius: 4px; }
.msg.user .bubble { background: var(--green); color: #fff; border-bottom-right-radius: 4px; }
.typing span { animation: blink 1s steps(4) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.w-quick { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 14px; border-top: 1px solid var(--line); }
.chip-btn {
  border: 1px solid var(--line);
  background: #fff;
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 12px;
  color: var(--muted);
}
.chip-btn:hover { border-color: var(--green); color: var(--green-dark); }
.w-input { display: flex; gap: 8px; padding: 10px 14px 14px; }
.chat-input {
  flex: 1;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 12px;
  font-size: 13px;
}
.chat-input:focus { outline: 2px solid var(--green-soft); border-color: var(--green); }

@media (max-width: 640px) {
  .fab { right: 14px; bottom: 14px; }
  .widget { right: 14px; bottom: 80px; height: 60vh; }
}
</style>
