import './style.css'
import { AGENTS, getAgentById, type Agent, type AgentId } from './agents'
import { sendChatMessage } from './api'

const app = document.querySelector<HTMLDivElement>('#app')!
if (!app) throw new Error('#app missing')

type Msg = { role: 'user' | 'assistant'; text: string }

const chatSessions = new Map<AgentId, { messages: Msg[]; sessionId?: string }>()

function getSession(agentId: AgentId) {
  let s = chatSessions.get(agentId)
  if (!s) {
    s = { messages: [] }
    chatSessions.set(agentId, s)
  }
  return s
}

function parseRoute(): { name: 'home' } | { name: 'chat'; agentId: AgentId } {
  const hash = window.location.hash.replace(/^#/, '') || '/'
  const parts = hash.split('/').filter(Boolean)
  if (parts[0] === 'chat' && parts[1]) {
    const agent = getAgentById(parts[1])
    if (agent) return { name: 'chat', agentId: agent.id }
  }
  return { name: 'home' }
}

function navigate(path: string) {
  window.location.hash = path.startsWith('#') ? path : `#${path}`
}

function render() {
  const route = parseRoute()
  app.replaceChildren()
  if (route.name === 'home') {
    app.appendChild(renderHome())
  } else {
    app.appendChild(renderChat(route.agentId))
  }
}

function renderHome(): HTMLElement {
  const root = document.createElement('div')
  root.className = 'page home'

  const header = document.createElement('header')
  header.className = 'home-header'
  const title = document.createElement('h1')
  title.textContent = '多角色智能体'
  const sub = document.createElement('p')
  sub.className = 'home-sub'
  sub.textContent = '选择一位角色开始对话'
  header.append(title, sub)

  const grid = document.createElement('div')
  grid.className = 'agent-grid'
  for (const agent of AGENTS) {
    grid.appendChild(agentCard(agent))
  }

  const foot = document.createElement('footer')
  foot.className = 'home-foot'
  foot.textContent = import.meta.env.VITE_USE_MOCK === 'false' ? '已连接后端模式（需配置 VITE_API_BASE）' : '演示模式：回复为本地模拟'

  root.append(header, grid, foot)
  return root
}

function agentCard(agent: Agent): HTMLElement {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'agent-card'
  btn.setAttribute('aria-label', `进入 ${agent.name}`)

  const imgWrap = document.createElement('div')
  imgWrap.className = 'agent-card__img-wrap'
  const img = document.createElement('img')
  img.src = agent.imageUrl
  img.alt = ''
  img.loading = 'lazy'
  img.decoding = 'async'
  imgWrap.appendChild(img)

  const cap = document.createElement('div')
  cap.className = 'agent-card__caption'
  const nameEl = document.createElement('span')
  nameEl.className = 'agent-card__name'
  nameEl.textContent = agent.name
  cap.appendChild(nameEl)

  btn.append(imgWrap, cap)
  btn.addEventListener('click', () => navigate(`/chat/${agent.id}`))
  return btn
}

function renderChat(agentId: AgentId): HTMLElement {
  const agent = getAgentById(agentId)
  if (!agent) {
    const err = document.createElement('div')
    err.className = 'page chat'
    err.textContent = '未知角色'
    return err
  }

  const session = getSession(agentId)

  const root = document.createElement('div')
  root.className = 'page chat'

  const top = document.createElement('div')
  top.className = 'chat-top'

  const back = document.createElement('button')
  back.type = 'button'
  back.className = 'btn-back'
  back.textContent = '← 返回'
  back.addEventListener('click', () => navigate('/'))

  const headInfo = document.createElement('div')
  headInfo.className = 'chat-head'
  const avWrap = document.createElement('div')
  avWrap.className = 'chat-avatar-wrap'
  const av = document.createElement('img')
  av.src = agent.imageUrl
  av.alt = ''
  av.className = 'chat-avatar'
  avWrap.appendChild(av)
  const titles = document.createElement('div')
  const h2 = document.createElement('h2')
  h2.className = 'chat-title'
  h2.textContent = agent.name
  titles.appendChild(h2)
  headInfo.append(avWrap, titles)

  top.append(back, headInfo)

  const list = document.createElement('div')
  list.className = 'chat-messages'
  list.setAttribute('role', 'log')
  list.setAttribute('aria-live', 'polite')

  const empty = document.createElement('div')
  empty.className = 'chat-empty'
  empty.textContent = '输入一句话，开始和 Ta 聊天吧。'

  function redrawMessages() {
    list.replaceChildren()
    if (session.messages.length === 0) {
      list.appendChild(empty)
      return
    }
    for (const m of session.messages) {
      list.appendChild(messageBubble(m))
    }
    list.scrollTop = list.scrollHeight
  }

  const form = document.createElement('form')
  form.className = 'chat-form'

  const input = document.createElement('textarea')
  input.className = 'chat-input'
  input.rows = 1
  input.placeholder = '输入消息…'
  input.autocomplete = 'off'

  const sendBtn = document.createElement('button')
  sendBtn.type = 'submit'
  sendBtn.className = 'btn-send'
  sendBtn.textContent = '发送'

  const status = document.createElement('div')
  status.className = 'chat-status'
  status.hidden = true

  form.append(input, sendBtn)

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const text = input.value.trim()
    if (!text) return

    input.value = ''
    input.style.height = 'auto'
    session.messages.push({ role: 'user', text })
    redrawMessages()
    sendBtn.disabled = true
    status.hidden = false
    status.textContent = '正在回复…'
    status.classList.remove('chat-status--error')

    try {
      const result = await sendChatMessage(agentId, text, session.sessionId)
      session.sessionId = result.sessionId ?? session.sessionId
      session.messages.push({ role: 'assistant', text: result.reply })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      status.textContent = msg
      status.classList.add('chat-status--error')
    } finally {
      sendBtn.disabled = false
      if (!status.classList.contains('chat-status--error')) {
        status.hidden = true
      }
      redrawMessages()
      list.scrollTop = list.scrollHeight
    }
  })

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      form.requestSubmit()
    }
  })

  input.addEventListener('input', () => {
    input.style.height = 'auto'
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`
  })

  redrawMessages()

  root.append(top, list, status, form)
  return root
}

function messageBubble(m: Msg): HTMLElement {
  const row = document.createElement('div')
  row.className = `msg msg--${m.role}`

  const bubble = document.createElement('div')
  bubble.className = 'msg-bubble'
  bubble.textContent = m.text
  row.appendChild(bubble)
  return row
}

window.addEventListener('hashchange', render)
render()
