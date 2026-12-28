import { copias, Recuperacao } from './Recuperacao'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Aviso, Botao } from '../../components'
import { db, type Licao } from '../../lib/supabase'
import Editor from '../editor/Editor'
import { recuperarRemoto, fila, type Rascunho } from './sincronizar'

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

type Abertura = { aula: Licao; restaurado?: string; revisao?: string }

function DocumentoRemoto({ aula, restaurado, revisao, abrir }: Abertura & { abrir: (valor: Abertura) => void }) {
  const chave = 'webprez.aula.' + aula.owner_id + '.' + aula.id
  const prefixo = chave + '.recuperacao.'
  const [id] = useState(() => prefixo + crypto.randomUUID())
  const [anteriores] = useState(() => copias(prefixo))
  const [recente, recuperar] = useState<string>()
  const [estado, status] = useState('Salvo no Supabase')
  const [falha, alertar] = useState(false)
  const [inicial] = useState(() => {
    if (restaurado !== undefined) return { texto:restaurado, pendente:true, antigo:undefined }
    if (revisao) return recuperarRemoto(aula, null)
    let local: Rascunho | null = null
    try {
      const dados = JSON.parse(localStorage.getItem(chave) ?? 'null')
      if (typeof dados?.texto === 'string' && typeof dados.versao === 'string') local = dados
    } catch { /* O servidor continua sendo a fonte de dados. */ }
    return recuperarRemoto(aula, local)
  })
  const [controle] = useState(() => fila(aula.atualizado_em, async ({ texto, versao }) => {
    const { data, error } = await db().from('lessons').update({ markdown: texto })
      .eq('id', aula.id).eq('atualizado_em', versao).select('atualizado_em').maybeSingle()
    if (error) throw error
    return data?.atualizado_em ?? null
  }, status, dados => {
    try {
      if (dados) localStorage.setItem(chave, JSON.stringify({ ...dados, id }))
      else if (JSON.parse(localStorage.getItem(chave) ?? 'null')?.id === id) localStorage.removeItem(chave)
      alertar(false)
    } catch { alertar(true) }
  }, ({texto}) => {
    recuperar(texto)
    try {
      localStorage.setItem(id, texto)
      // Uma edição bloqueada nunca deve voltar para a fila ao recarregar.
      if (JSON.parse(localStorage.getItem(chave) ?? 'null')?.id === id) localStorage.removeItem(chave)
      alertar(false)
    } catch { alertar(true) }
  }))

  useEffect(() => {
    function outraAba(e: StorageEvent) {
      if (e.key !== chave) return
      void controle.outraAba(e.newValue === null, async () => {
        const { data } = await db().from('lessons').select('*').eq('id', aula.id).single().throwOnError()
        return data
      }, nova => abrir({ aula:nova, revisao:nova.atualizado_em }))
    }
    controle.iniciar()
    if (inicial.pendente) controle.alterar(inicial.texto)
    window.addEventListener('storage', outraAba)
    window.addEventListener('online', controle.gravar)
    window.addEventListener('pagehide', controle.gravar)
    return () => {
      window.removeEventListener('storage', outraAba)
      window.removeEventListener('online', controle.gravar)
      window.removeEventListener('pagehide', controle.gravar)
      void controle.gravar()
      controle.encerrar()
    }
  }, [controle, chave, inicial, aula.id, abrir])

  const disponiveis = [...anteriores]
  if (inicial.antigo !== undefined) disponiveis.push({chave, texto:inicial.antigo})
  if (recente !== undefined) disponiveis.push({chave:id, texto:recente})
  return <>
    {disponiveis.filter(c => c.chave === id || c.texto !== aula.markdown).map(c =>
      <Recuperacao key={c.chave} aula={aula} texto={c.texto} restaurar={(aula, restaurado) => {
        controle.bloquear()
        abrir({ aula, restaurado, revisao:crypto.randomUUID() })
      }}/>)}
    <Editor documento={{ id:aula.id, versaoSalva:controle.versaoSalva, texto: inicial.texto, estado: estado + (falha ? ' · Sem cópia local' : ''),
      alterar: controle.alterar, salvar: controle.gravar, materia: aula.subject_id, titulo: aula.titulo }}/>
  </>
}

export default function Abrir({ materia, numero }: { materia: string; numero: number }) {
  const [abertura, definir] = useState<Abertura>()
  const [erro, avisar] = useState('')
  useEffect(() => {
    let ativo = true
    db().from('lessons').select('*').eq('subject_id', materia).eq('numero', numero).maybeSingle()
      .then(({data,error}) => {
        if (!ativo) return
        if (error || !data) avisar(error ? 'Erro ao carregar a aula.' : 'Aula não encontrada.')
        else definir({aula:data})
      })
    return () => { ativo = false }
  }, [materia, numero])
  if (erro) return <Aviso>{erro} <Link to="/materias">Biblioteca</Link>
    <Botao onClick={() => location.reload()}>Tentar novamente</Botao></Aviso>
  return abertura ? <DocumentoRemoto key={abertura.revisao ?? abertura.aula.id} {...abertura} abrir={definir}/> : <Aviso>Carregando aula…</Aviso>
}
