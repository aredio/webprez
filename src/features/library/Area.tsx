import { lazy, useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { Aviso, Botao, Campo } from '../../components'
import { configurado, db } from '../../lib/supabase'
import s from './library.module.css'

const Demo = lazy(() => import('../presenter/Demo'))
const Biblioteca = lazy(() => import('./Biblioteca'))
const Abrir = lazy(() => import('./Abrir'))
const Editor = lazy(() => import('../editor/Editor'))

function Login() {
  const [ocupado, esperar] = useState(false)
  const [erro, avisar] = useState(false)
  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    esperar(true)
    try {
      const { error } = await db().auth.signInWithPassword({
        email: String(form.get('email')).trim(), password: String(form.get('senha')),
      })
      avisar(!!error)
    } catch { avisar(true) }
    finally { esperar(false) }
  }
  return <form className={s.login} onSubmit={entrar}>
    <strong>WebPrez</strong><h1>Acesso do professor</h1>
    <Campo rotulo="E-mail" type="email" name="email" autoComplete="username" required/>
    <Campo rotulo="Senha" type="password" name="senha" autoComplete="current-password" required/>
    {erro && <Aviso>Não foi possível entrar. Confira os dados e sua conexão.</Aviso>}
    <Botao type="submit" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</Botao>
  </form>
}

export default function Area({ caminho }: { caminho: string }) {
  const [acesso, definir] = useState<'carregando'|'login'|'erro'|'negado'|'ok'>('carregando')
  const { materia, numero } = useParams()
  useEffect(() => {
    if (!configurado) return
    let geracao = 0
    const { data } = db().auth.onAuthStateChange((evento, sessao) => {
      if (evento === 'TOKEN_REFRESHED') return
      const atual = ++geracao
      if (!sessao) return definir('login')
      setTimeout(async () => {
        if (atual !== geracao) return
        const { data, error } = await db().rpc('eh_professor')
        if (atual === geracao) definir(error ? 'erro' : data === true ? 'ok' : 'negado')
      }, 0)
    })
    return () => { geracao++; data.subscription.unsubscribe() }
  }, [])
  if (!configurado) return <main className={s.login}><h1>WebPrez</h1>
    <Aviso>Configure a URL e a chave pública do Supabase em .env.local. Consulte docs/SUPABASE.md.</Aviso></main>
  if (acesso === 'login') return <Login/>
  if (acesso === 'carregando') return <Aviso>Verificando acesso…</Aviso>
  if (acesso !== 'ok') return <div className={s.login}>
    <Aviso>{acesso === 'negado' ? 'Esta conta não tem acesso.' : 'Não foi possível verificar o acesso.'}</Aviso>
    <Botao onClick={() => location.reload()}>Tentar novamente</Botao>
    <Botao secundario onClick={() => db().auth.signOut({ scope:'local' })}>Sair</Botao>
  </div>
  if (caminho === '/demo') return <Demo/>
  if (caminho === '/editor') return <Editor/>
  if (materia && numero) return <Abrir key={materia + numero} materia={materia} numero={Number(numero)}/>
  return <Biblioteca materia={materia}/>
}
