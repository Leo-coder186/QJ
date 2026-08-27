const SYSTEM_PROMPT = `你是「骑迹」城市骑行 App 的骑行助手，专业、友好、简洁。请用中文回答，围绕骑行安全、骑行技巧、路线建议、装备、注意事项等话题。回答控制在 200 字以内，可适当分点。`

export async function chatDeepSeek(key, history) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history
  ]
  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature: 0.7,
      stream: false
    })
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`DeepSeek ${res.status}: ${text.slice(0, 200)}`)
  }
  const data = await res.json()
  return data.choices?.[0]?.message?.content || '（未收到回复）'
}
