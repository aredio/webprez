import { Recuperacao } from './Recuperacao'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Aviso, Botao } from '../../components'
import { db, type Licao } from '../../lib/supabase'
import Editor from '../editor/Editor'
import { abrirSessao, lerAula, lerParaAbrir, observar, snapshot } from './sessoes'
import { exportar } from './arquivos'

export type Documento = {
  id: string
  versaoSalva: () => string | null
  texto: string
  estado: string
  alterar: (texto: string) => void
  salvar: () => void
  materia: string
  titulo: string
}

function preparar(aula:Licao, copia?:{chave:string; texto:string}, sincronizada = false) {
  const sessao = abrirSessao(aula, async ({texto,versao}) => {
    const { data, error } = await db().from('lessons').update({ markdown: texto })
      .eq('id', aula.id).eq('atualizado_em', versao).select('atualizado_em').maybeSingle()
    if (error) throw error
    return data?.atualizado_em ?? null
  }, copia, sincronizada)
  return {aula,sessao}
}

type Abertura = ReturnType<typeof preparar>

function DocumentoRemoto({ aula, sessao, abrir }: Abertura & { abrir: (valor:Abertura) => void }) {
  const {controle,chave} = sessao
  useSyncExternalStore(observar,snapshot)
  const atual = lerAula(aula)
  const texto = atual.texto ?? aula.markdown
  useEffect(() => {
    function outraAba(e: StorageEvent) {
      if (e.key !== chave) return
      void controle.outraAba(e.newValue === null, async () => {
        const { data } = await db().from('lessons').select('*').eq('id', aula.id).single().throwOnError()
        return data
      }, nova => abrir(preparar(nova,undefined,true)))
    }
    sessao.entrar()
    window.addEventListener('storage', outraAba)
    window.addEventListener('online', controle.gravar)
    window.addEventListener('pagehide', controle.gravar)
    return () => {
      window.removeEventListener('storage', outraAba)
      window.removeEventListener('online', controle.gravar)
      window.removeEventListener('pagehide', controle.gravar)
      sessao.sair()
    }
  }, [controle, chave, sessao, aula.id, abrir])

  return <>
    {sessao.copias.map(c =>
      <Recuperacao key={c.chave} aula={aula} texto={c.texto}
        descartar={c.chave === sessao.id ? undefined : () => sessao.descartar(c)}
        permitir={atual.restaurar}
        restaurar={remota => abrir(preparar(remota,c))}/>)}
    {atual.bloqueado ? <Aviso>
      {!atual.duravel && 'A última edição está apenas na memória. Exporte antes de sair. '}
      {atual.mensagem}{' '}
      <button onClick={() => exportar(aula.titulo,texto)}>Exportar .md</button>{' '}
      {atual.tentar && <button onClick={sessao.tentar}>Tentar salvar novamente</button>}{' '}
      <Link to="/materias">Biblioteca</Link></Aviso> :
      <Editor documento={{ id:aula.id, versaoSalva:controle.versaoSalva, texto, estado:atual.mensagem,
        alterar:sessao.alterar, salvar:controle.gravar, materia:aula.subject_id, titulo:aula.titulo }}/>}
  </>
}

export default function Abrir({ materia, numero }: { materia: string; numero: number }) {
  const [abertura, definir] = useState<Abertura>()
  const [erro, avisar] = useState('')
  useEffect(() => {
    let ativo = true
    lerParaAbrir(() => db().from('lessons').select('*').eq('subject_id', materia).eq('numero', numero).maybeSingle())
      .then(({data,error}) => {
        if (!ativo) return
        if (error || !data) avisar(error ? 'Erro ao carregar a aula.' : 'Aula não encontrada.')
        else definir(preparar(data))
      })
    return () => { ativo = false }
  }, [materia, numero])
  if (erro) return <Aviso>{erro} <Link to="/materias">Biblioteca</Link>
    <Botao onClick={() => location.reload()}>Tentar novamente</Botao></Aviso>
  return abertura ? <DocumentoRemoto key={abertura.sessao.id} {...abertura} abrir={definir}/> : <Aviso>Carregando aula…</Aviso>
}
