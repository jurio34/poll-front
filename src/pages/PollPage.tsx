import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { ApiError, getPoll, getResults, vote, type OptionResult, type Poll } from '../api'
import { myVote, rememberPoll, rememberVote } from '../storage'
import { describeDeadline, fromApiDate } from '../time'
import { NotFound } from './NotFound'

const REFRESH_MS = 5000

export function PollPage() {
  const { id = '' } = useParams()
  // A key reinicia o estado ao navegar de uma enquete para outra.
  return <PollLoader key={id} id={id} />
}

function PollLoader({ id }: { id: string }) {
  const [poll, setPoll] = useState<Poll | null>(null)
  const [failure, setFailure] = useState<'missing' | 'offline' | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    getPoll(id, controller.signal)
      .then((loaded) => {
        setPoll(loaded)
        rememberPoll({ id, question: loaded.question, closesAt: loaded.closesAt })
        document.title = `${loaded.question} · AskIt`
      })
      .catch((e) => {
        if (controller.signal.aborted) return
        // 400 é um id que nem tem formato de UUID.
        const missing = e instanceof ApiError && (e.status === 404 || e.status === 400)
        setFailure(missing ? 'missing' : 'offline')
      })
    return () => controller.abort()
  }, [id, attempt])

  if (failure === 'missing') return <NotFound />
  if (failure === 'offline')
    return (
      <section className="notice">
        <h1>A enquete não carregou</h1>
        <p>O servidor não respondeu. Pode ser a sua conexão ou uma instabilidade nossa.</p>
        <button
          className="button button-light"
          onClick={() => {
            setFailure(null)
            setAttempt(attempt + 1)
          }}
        >
          Tentar de novo
        </button>
      </section>
    )
  if (!poll)
    return (
      <p className="notice" role="status">
        Carregando enquete…
      </p>
    )
  return <PollView poll={poll} />
}

function PollView({ poll }: { poll: Poll }) {
  const closesAt = fromApiDate(poll.closesAt)
  const [now, setNow] = useState(Date.now)
  const [votedFor, setVotedFor] = useState(() => myVote(poll.pollId))
  const [peeking, setPeeking] = useState(false)
  const closed = now >= closesAt.getTime()
  const canVote = !closed && !votedFor

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="split">
      <section className="intro">
        <p className="deadline">{describeDeadline(closesAt, now)}</p>
        <h1>{poll.question}</h1>
        <ShareLink />
      </section>

      <div className="sheet">
        {canVote && !peeking ? (
          <VoteForm
            poll={poll}
            onVoted={(optionId) => {
              rememberVote(poll.pollId, optionId)
              setVotedFor(optionId)
            }}
            onPeek={() => setPeeking(true)}
          />
        ) : (
          <Results pollId={poll.pollId} votedFor={votedFor} live={!closed}>
            {canVote && (
              <button className="text-button" onClick={() => setPeeking(false)}>
                Voltar e votar
              </button>
            )}
          </Results>
        )}
      </div>
    </div>
  )
}

function ShareLink() {
  const [status, setStatus] = useState('Copiar link')
  const url = window.location.origin + window.location.pathname

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Link copiado')
    } catch {
      setStatus('Selecione e copie')
    }
    setTimeout(() => setStatus('Copiar link'), 2500)
  }

  return (
    <div className="share">
      <input readOnly aria-label="Link da enquete" value={url} onFocus={(e) => e.target.select()} />
      <button onClick={copy} aria-live="polite">
        {status}
      </button>
    </div>
  )
}

function voteErrorMessage(error: unknown) {
  const status = error instanceof ApiError ? error.status : 0
  if (status === 409) return 'Este e-mail já votou nesta enquete.'
  if (status === 422) return 'Esta enquete já foi encerrada.'
  if (status === 400) return 'Confira o e-mail e tente de novo.'
  return 'Seu voto não foi enviado. Tente de novo em instantes.'
}

function VoteForm(props: {
  poll: Poll
  onVoted: (optionId: string) => void
  onPeek: () => void
}) {
  const [selected, setSelected] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    // Minúsculas para que Ana@x.com e ana@x.com contem como a mesma pessoa.
    const address = email.trim().toLowerCase()
    if (!selected) return setError('Escolha uma opção.')
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError('Informe um e-mail válido.')

    setError('')
    setSending(true)
    try {
      await vote(props.poll.pollId, selected, address)
      props.onVoted(selected)
    } catch (e) {
      setError(voteErrorMessage(e))
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset className="field">
        <legend>Escolha uma opção</legend>
        {props.poll.options.map((option) => (
          <label className="choice" key={option.optionId}>
            <input
              type="radio"
              name="option"
              checked={selected === option.optionId}
              onChange={() => setSelected(option.optionId)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="field">
        <label htmlFor="email">Seu e-mail</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          placeholder="voce@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <small>Usado só para garantir um voto por pessoa.</small>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="button" disabled={sending}>
          {sending ? 'Enviando…' : 'Votar'}
        </button>
        <button type="button" className="text-button" onClick={props.onPeek}>
          Ver resultado parcial
        </button>
      </div>
    </form>
  )
}

function Results(props: {
  pollId: string
  votedFor?: string
  live: boolean
  children?: React.ReactNode
}) {
  const { pollId, live } = props
  const [results, setResults] = useState<OptionResult[] | null>(null)
  const [stale, setStale] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const load = () => {
      if (document.hidden) return
      getResults(pollId, controller.signal)
        .then((data) => {
          setResults(data.sort((a, b) => b.votes - a.votes || a.label.localeCompare(b.label)))
          setStale(false)
        })
        .catch(() => {
          if (!controller.signal.aborted) setStale(true)
        })
    }
    load()
    document.addEventListener('visibilitychange', load)
    const timer = live ? setInterval(load, REFRESH_MS) : undefined
    return () => {
      controller.abort()
      document.removeEventListener('visibilitychange', load)
      clearInterval(timer)
    }
  }, [pollId, live])

  const total = results?.reduce((sum, r) => sum + r.votes, 0) ?? 0
  const top = results?.[0]?.votes ?? 0

  return (
    <section aria-labelledby="results-title">
      <div className="results-head">
        <h2 id="results-title">{live ? 'Resultado parcial' : 'Resultado final'}</h2>
        {results && <span>{total === 1 ? '1 voto' : `${total} votos`}</span>}
      </div>

      {!results && !stale && <p role="status">Contando os votos…</p>}
      {results && total === 0 && (
        <p>{live ? 'Ninguém votou ainda. Mande o link para começar.' : 'Encerrou sem votos.'}</p>
      )}

      {results && (
        <ol className="results">
          {results.map((r) => {
            const percent = total ? Math.round((r.votes / total) * 100) : 0
            return (
              <li key={r.optionId} className={top > 0 && r.votes === top ? 'leading' : ''}>
                <div className="result-label">
                  <span>
                    {r.label}
                    {r.optionId === props.votedFor && <em>seu voto</em>}
                  </span>
                  <strong>{percent}%</strong>
                </div>
                <div className="bar" aria-hidden="true">
                  <div style={{ width: `${percent}%` }} />
                </div>
                <small>{r.votes === 1 ? '1 voto' : `${r.votes} votos`}</small>
              </li>
            )
          })}
        </ol>
      )}

      {stale && (
        <p className="error" role="alert">
          {results
            ? 'Sem conexão com o servidor. Estes números podem estar desatualizados.'
            : 'Não conseguimos carregar o resultado.'}
        </p>
      )}
      {props.children}
    </section>
  )
}
