const BASE = `${(import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')}/api`

export type Option = { optionId: string; label: string }
export type OptionResult = Option & { votes: number }
export type Poll = {
  pollId: string
  question: string
  closesAt: string
  options: Option[]
}

/** status 0 significa que a API não respondeu (rede fora ou CORS). */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`API respondeu ${status}`)
    this.status = status
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(BASE + path, init)
  } catch (error) {
    if (init?.signal?.aborted) throw error
    throw new ApiError(0)
  }
  if (!response.ok) throw new ApiError(response.status)
  return response
}

const post = (path: string, body: unknown) =>
  request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

export async function createPoll(input: {
  question: string
  closesAt: string
  options: string[]
}): Promise<Poll> {
  return (await post('/polls', input)).json()
}

export async function getPoll(id: string, signal?: AbortSignal): Promise<Poll> {
  return (await request(`/polls/${encodeURIComponent(id)}`, { signal })).json()
}

export async function getResults(id: string, signal?: AbortSignal): Promise<OptionResult[]> {
  return (await request(`/polls/${encodeURIComponent(id)}/results`, { signal })).json()
}

export async function vote(pollId: string, optionId: string, email: string): Promise<void> {
  await post(`/polls/${encodeURIComponent(pollId)}/votes`, { optionId, email })
}
