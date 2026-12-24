// A API não lista enquetes nem diz em quem você votou; isso fica no navegador.
export type RecentPoll = { id: string; question: string; closesAt: string }

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Armazenamento bloqueado ou cheio: o site funciona sem ele.
  }
}

export const recentPolls = () => read<RecentPoll[]>('askit:recentes', [])

export function rememberPoll(poll: RecentPoll) {
  write('askit:recentes', [poll, ...recentPolls().filter((p) => p.id !== poll.id)].slice(0, 5))
}

export const myVote = (pollId: string) =>
  read<Record<string, string>>('askit:votos', {})[pollId]

export function rememberVote(pollId: string, optionId: string) {
  write('askit:votos', { ...read<Record<string, string>>('askit:votos', {}), [pollId]: optionId })
}
