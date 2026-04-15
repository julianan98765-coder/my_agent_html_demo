export type AgentId = 'beilehu' | 'jessie' | 'sunwukong' | 'libai' | 'einstein'

export interface Agent {
  readonly id: AgentId
  /** 展示全名 */
  readonly name: string
  /** 头像 URL（与仓库内 agent images/链接.md 一致） */
  readonly imageUrl: string
}

export const AGENTS: readonly Agent[] = [
  {
    id: 'beilehu',
    name: '贝乐虎大侦探',
    imageUrl:
      'https://raw.githubusercontent.com/julianan98765-coder/my-agent-images/refs/heads/main/%E8%B4%9D%E4%B9%90%E8%99%8E%E5%A4%A7%E4%BE%A6%E6%8E%A2.png',
  },
  {
    id: 'jessie',
    name: '英语外教 Jessie',
    imageUrl:
      'https://raw.githubusercontent.com/julianan98765-coder/my-agent-images/refs/heads/main/%E8%8B%B1%E8%AF%AD%E5%A4%96%E6%95%99.png',
  },
  {
    id: 'sunwukong',
    name: '孙悟空',
    imageUrl:
      'https://raw.githubusercontent.com/julianan98765-coder/my-agent-images/13eef602e6785cbd7663340696d8ea3c6701201f/%E5%AD%99%E6%82%9F%E7%A9%BA.png',
  },
  {
    id: 'libai',
    name: '李白',
    imageUrl:
      'https://raw.githubusercontent.com/julianan98765-coder/my-agent-images/refs/heads/main/%E6%9D%8E%E7%99%BD.png',
  },
  {
    id: 'einstein',
    name: '爱因斯坦',
    imageUrl:
      'https://raw.githubusercontent.com/julianan98765-coder/my-agent-images/refs/heads/main/%E7%88%B1%E5%9B%A0%E6%96%AF%E5%9D%A6.png',
  },
]

export function getAgentById(id: string): Agent | undefined {
  return AGENTS.find((a) => a.id === id)
}
