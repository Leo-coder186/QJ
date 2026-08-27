// 浏览器语音合成（Web Speech API），免费、零后端
let voice = null

function pickVoice() {
  const voices = window.speechSynthesis?.getVoices() || []
  return voices.find(v => v.lang === 'zh-CN') || voices.find(v => v.lang.startsWith('zh')) || null
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  voice = pickVoice()
  window.speechSynthesis.onvoiceschanged = () => { voice = pickVoice() }
}

export function speak(text, { onend } = {}) {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  u.rate = 1
  u.pitch = 1
  if (voice) u.voice = voice
  if (onend) u.onend = onend
  window.speechSynthesis.speak(u)
}

export function stopSpeak() {
  window.speechSynthesis?.cancel()
}

export function speaking() {
  return window.speechSynthesis?.speaking || false
}
