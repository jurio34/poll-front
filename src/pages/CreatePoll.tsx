import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError, createPoll } from '../api'
import { recentPolls } from '../storage'
import { describeDeadline, fromApiDate, toApiDate, toInputDate } from '../time'

const MIN_OPTIONS = 2
const MAX_OPTIONS = 5
const HOUR = 3_600_000

const DURATIONS = [
  { id: 'hour', label: '1 hora', ms: HOUR },
  { id: 'day', label: '1 dia', ms: 24 * HOUR },
  { id: 'week', label: '1 semana', ms: 7 * 24 * HOUR },
  { id: 'custom', label: 'Outra data', ms: 0 },
]

export function CreatePoll() {
  const navigate = useNavigate()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [duration, setDuration] = useState('day')
  const [customDate, setCustomDate] = useState(() => toInputDate(new Date(Date.now() + 48 * HOUR)))
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [recent] = useState(recentPolls)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const focusNext = useRef<number | null>(null)

  useEffect(() => {
    document.title = 'AskIt'
  }, [])

  useEffect(() => {
    if (focusNext.current === null) return
    inputs.current[focusNext.current]?.focus()
    focusNext.current = null
  }, [options.length])

  function addOption() {
    focusNext.current = options.length
    setOptions([...options, ''])
  }

  function removeOption(index: number) {
    focusNext.current = Math.max(0, index - 1)
    setOptions(options.filter((_, i) => i !== index))
  }

  function handleOptionKey(event: KeyboardEvent, index: number) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (index < options.length - 1) inputs.current[index + 1]?.focus()
    else if (options.length < MAX_OPTIONS && options[index].trim()) addOption()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const labels = options.map((o) => o.trim()).filter(Boolean)
    const preset = DURATIONS.find((d) => d.id === duration)!
    const closesAt = preset.ms ? new Date(Date.now() + preset.ms) : new Date(customDate)

    if (!question.trim()) return setError('Escreva a pergunta.')
    if (labels.length < MIN_OPTIONS) return setError('Preencha pelo menos duas opções.')
    if (new Set(labels.map((l) => l.toLowerCase())).size < labels.length)
      return setError('Há opções repetidas. Mude uma delas.')
    if (!(closesAt.getTime() > Date.now())) return setError('Escolha uma data no futuro.')

    setError('')
    setSending(true)
    try {
      const poll = await createPoll({
        question: question.trim(),
        closesAt: toApiDate(closesAt),
        options: labels,
      })
      navigate(`/enquete/${poll.pollId}`)
    } catch (e) {
      setSending(false)
      setError(
        e instanceof ApiError && e.status === 400
          ? 'A enquete não foi aceita. Revise os textos e a data.'
          : 'Não conseguimos falar com o servidor. Tente de novo em instantes.',
      )
    }
  }

  return (
    <div className="split">
      <section className="intro">
        <h1>Pergunte. Mande o link. Veja o que deu.</h1>
        <p>Quem recebe o link vota só com o e-mail, uma vez por enquete.</p>

        {recent.length > 0 && (
          <nav className="recent" aria-labelledby="recent-title">
            <h2 id="recent-title">Vistas neste navegador</h2>
            <ul>
              {recent.map((poll) => (
                <li key={poll.id}>
                  <Link to={`/enquete/${poll.id}`}>
                    <span>{poll.question}</span>
                    <small>{describeDeadline(fromApiDate(poll.closesAt), Date.now())}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </section>

      <form className="sheet" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <div className="field-head">
            <label htmlFor="question">Pergunta</label>
            <small>{question.length}/100</small>
          </div>
          <textarea
            id="question"
            className="question-input"
            rows={2}
            maxLength={100}
            placeholder="Onde vai ser o almoço de sexta?"
            value={question}
            onChange={(e) => setQuestion(e.target.value.replace(/\n/g, ' '))}
          />
        </div>

        <fieldset className="field">
          <legend>Opções</legend>
          {options.map((option, index) => (
            <div className="option-input" key={index}>
              <input
                ref={(el) => {
                  inputs.current[index] = el
                }}
                aria-label={`Opção ${index + 1}`}
                placeholder={`Opção ${index + 1}`}
                maxLength={50}
                autoComplete="off"
                value={option}
                onChange={(e) =>
                  setOptions(options.map((o, i) => (i === index ? e.target.value : o)))
                }
                onKeyDown={(e) => handleOptionKey(e, index)}
              />
              {options.length > MIN_OPTIONS && (
                <button
                  type="button"
                  aria-label={`Remover opção ${index + 1}`}
                  onClick={() => removeOption(index)}
                >
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="m2 2 8 8M10 2l-8 8" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          {options.length < MAX_OPTIONS && (
            <button type="button" className="text-button" onClick={addOption}>
              Adicionar opção
            </button>
          )}
        </fieldset>

        <fieldset className="field">
          <legend>Fica aberta por</legend>
          <div className="segments">
            {DURATIONS.map((d) => (
              <label key={d.id}>
                <input
                  type="radio"
                  name="duration"
                  checked={duration === d.id}
                  onChange={() => setDuration(d.id)}
                />
                <span>{d.label}</span>
              </label>
            ))}
          </div>
          {duration === 'custom' && (
            <input
              type="datetime-local"
              aria-label="Data e hora de encerramento"
              min={toInputDate(new Date())}
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
            />
          )}
        </fieldset>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="button" disabled={sending}>
          {sending ? 'Criando…' : 'Criar enquete'}
        </button>
      </form>
    </div>
  )
}
