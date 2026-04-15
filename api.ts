import type { AgentId } from './agents'
import { getAgentById } from './agents'

export interface ChatResult {
  reply: string
  sessionId?: string
}

function useMockMode(): boolean {
  const v = import.meta.env.VITE_USE_MOCK
  if (v === 'false' || v === '0') return false
  return true
}

function apiBase(): string {
  return (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')
}

/**
 * 发送用户消息。演示模式返回本地模拟回复；关闭演示模式时请求 `VITE_API_BASE + /api/chat`。
 */
export async function sendChatMessage(
  agentId: AgentId,
  message: string,
  sessionId?: string,
): Promise<ChatResult> {
  if (useMockMode()) {
    await delay(380 + Math.floor(Math.random() * 280))
    const agent = getAgentById(agentId)
    const name = agent?.name ?? agentId
    return {
      reply: `【演示模式】${name}：已收到你的消息「${message}」。接入后端后，这里将显示百炼智能体的真实回复。`,
      sessionId: sessionId ?? `mock-${agentId}`,
    }
  }

  const base = apiBase()
  if (!base) {
    throw new Error('未配置 VITE_API_BASE，无法请求后端。请在 .env 中设置，或开启 VITE_USE_MOCK=true。')
  }

  const url = `${base}/api/chat`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ agentId, message, sessionId }),
  })

  const raw = await res.text()
  if (!res.ok) {
    throw new Error(raw || `请求失败 HTTP ${res.status}`)
  }

  let data: unknown
  try {
    data = JSON.parse(raw) as unknown
  } catch {
    throw new Error(`响应不是合法 JSON：${raw.slice(0, 200)}`)
  }

  if (typeof data !== 'object' || data === null) {
    throw new Error('响应格式异常')
  }

  const obj = data as Record<string, unknown>
  const reply =
    typeof obj.reply === 'string'
      ? obj.reply
      : typeof obj.text === 'string'
        ? obj.text
        : typeof obj.message === 'string'
          ? obj.message
          : ''
  if (!reply) {
    throw new Error('响应中未找到 reply / text / message 字段')
  }

  return {
    reply,
    sessionId: typeof obj.sessionId === 'string' ? obj.sessionId : sessionId,
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
