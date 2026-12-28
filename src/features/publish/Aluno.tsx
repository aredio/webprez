import { lazy, Suspense, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { lerPublicacao, type Copia } from './leitura'
import s from './aluno.module.css'

const Aula = lazy(() => import('./AulaPublicada'))

function Leitura({ token }: { token: string }) {
  const [copia, receber] = useState<Copia | null>()
  const [erro, avisar] = useState(false)
  useEffect(() => {
    const ctrl = new AbortController()
    lerPublicacao(token, AbortSignal.any([ctrl.signal,AbortSignal.timeout(15000)]))
      .then(dados => { if (!ctrl.signal.aborted) receber(dados) })
      .catch(() => { if (!ctrl.signal.aborted) avisar(true) })
    return () => ctrl.abort()
  }, [token])

  const carregando = <p role="status">Carregando aula…</p>
  return <main className={s.aluno}>
    <meta name="robots" content="noindex,nofollow,noarchive" />
    {erro ? <div role="alert">
      <p>Não foi possível carregar a aula.</p>
      <button onClick={() => location.reload()}>Tentar novamente</button>
    </div> : copia === undefined ? carregando : copia === null ?
      <div><h1>Aula indisponível</h1><p>Confira o link com o professor.</p></div> :
      <Suspense fallback={carregando}><Aula copia={copia} token={token}/></Suspense>}
  </main>
}

export default function Aluno() {
  const { token = '' } = useParams()
  return <Leitura key={token} token={token}/>
}
