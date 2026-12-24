import { Link } from 'react-router'

export function NotFound() {
  return (
    <section className="notice">
      <h1>Não achamos essa enquete</h1>
      <p>Confira se o link foi copiado inteiro ou crie uma nova.</p>
      <Link to="/" className="button button-light">
        Criar enquete
      </Link>
    </section>
  )
}
