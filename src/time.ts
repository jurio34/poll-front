// A API usa LocalDateTime, sem fuso. O servidor roda em UTC, então as datas
// são enviadas e lidas como UTC e só viram horário local na tela.
export const toApiDate = (date: Date) => date.toISOString().slice(0, 19)
export const fromApiDate = (value: string) => new Date(`${value}Z`)

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})
const relativeFormat = new Intl.RelativeTimeFormat('pt-BR')

export function describeDeadline(closesAt: Date, now: number) {
  const minutes = Math.ceil((closesAt.getTime() - now) / 60_000)
  if (minutes <= 0) return `Encerrada em ${dateFormat.format(closesAt)}`
  if (minutes < 60) return `Encerra ${relativeFormat.format(minutes, 'minute')}`
  if (minutes < 48 * 60) return `Encerra ${relativeFormat.format(Math.round(minutes / 60), 'hour')}`
  return `Encerra ${relativeFormat.format(Math.round(minutes / 1440), 'day')}`
}
