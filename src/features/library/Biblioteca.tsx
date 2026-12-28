import { paginar } from './paginar'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Aviso, Barra, Botao, Campo } from '../../components'
import { db, type Materia, type Resumo } from '../../lib/supabase'
import { exportar } from './arquivos'
import s from './library.module.css'

const normalizar = (v: string) => v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
const cores = ['--acao','--materia-verde','--materia-terra','--materia-roxa','--materia-azul']

export default function Biblioteca({ materia }: { materia?: string }) {
  const [materias, definir] = useState<Materia[]>([])
  const [aulas, listar] = useState<Resumo[]>([])
  const [busca, buscar] = useState('')
  const [erro, avisar] = useState('')
  const [ocupado, esperar] = useState(true)
  const [pronto, iniciar] = useState(false)
  const [versao, renovar] = useState(0)

  useEffect(() => {
    let ativo = true
    async function carregar() {
      esperar(true)
      try {
        const [m,a] = await Promise.all([
          paginar<Materia>((de,ate) => db().from('subjects').select('id,nome,cor,ordem',{count:'exact'})
            .order('ordem').range(de,ate)),
          paginar<Resumo>((de,ate) => db().from('lessons').select('id,subject_id,numero,titulo,atualizado_em',{count:'exact'})
            .order('numero').order('id').range(de,ate)),
        ])
        if (!ativo) return
        definir(m); listar(a); iniciar(true); avisar('')
      } catch { if (ativo) avisar('Não foi possível carregar a biblioteca.') }
      finally { if (ativo) esperar(false) }
    }
    void carregar()
    return () => { ativo = false }
  }, [versao])

  const atual = materias.find(m => m.id === materia)
  const lista = aulas.filter(a => a.subject_id === materia)
  const termo = normalizar(busca.trim())
  const filtrar = (a: Resumo) => normalizar(a.numero + ' ' + a.titulo).includes(termo)
  const visiveis = materias.filter(m => normalizar(m.nome).includes(termo) ||
    aulas.some(a => a.subject_id === m.id && filtrar(a)))

  async function executar(acao: () => Promise<void>, recarregar = true) {
    esperar(true); avisar('')
    try {
      await acao()
      if (recarregar) renovar(n => n + 1)
    } catch { avisar('Operação não concluída. Confira a conexão e atualize a lista antes de tentar novamente.') }
    finally { esperar(false) }
  }

  function criar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const dados = new FormData(form)
    const nome = String(dados.get('nome')).trim()
    if (!nome) return avisar('Informe um nome.')
    void executar(async () => {
      if (atual) {
        await db().from('lessons').insert({ subject_id: materia, titulo: nome, markdown: '# ' + nome }).throwOnError()
      } else {
        await db().from('subjects').insert({ nome, cor: dados.get('cor'), ordem: (materias.at(-1)?.ordem ?? 0)+1 }).throwOnError()
      }
      form.reset(); buscar('')
    })
  }

  function controles(item: Materia | Resumo, itens: (Materia | Resumo)[]) {
    const aula = 'numero' in item
    const nome = aula ? item.titulo : item.nome
    const i = itens.indexOf(item)
    function mover(destino: number) {
      void executar(async () => {
        await db().rpc('trocar_posicao', { materia: materia ?? null, primeiro: item.id, segundo: itens[destino].id }).throwOnError()
      })
    }
    function excluir() {
      if (!confirm(`Excluir “${nome}”${aula ? '' : ' e todas as suas aulas'}?`)) return
      void executar(async () => {
        const query = db().from(aula ? 'lessons' : 'subjects').delete().eq('id', item.id)
        if (aula) query.eq('atualizado_em', item.atualizado_em)
        await query.select('id').single().throwOnError()
      })
    }
    return <div className={s.acoes} role="group" aria-label={nome}>
      <button disabled={ocupado || !i || !!termo} aria-label={'Subir ' + nome} onClick={() => mover(i-1)}>↑</button>
      <button disabled={ocupado || i === itens.length-1 || !!termo} aria-label={'Descer ' + nome} onClick={() => mover(i+1)}>↓</button>
      {aula && <>
        <button disabled={ocupado} onClick={() => executar(async () => {
          const { data } = await db().from('lessons').select('markdown').eq('id', item.id).single().throwOnError()
          await db().from('lessons').insert({ subject_id: materia, titulo: nome + ' (cópia)', markdown: data.markdown }).throwOnError()
        })}>Duplicar</button>
        <button disabled={ocupado} onClick={() => executar(async () => {
          const { data } = await db().from('lessons').select('markdown').eq('id', item.id).single().throwOnError()
          exportar(nome, data.markdown)
        }, false)}>Exportar .md</button>
      </>}
      <button disabled={ocupado} onClick={excluir}>Excluir</button>
    </div>
  }

  return <main className={s.biblioteca}>
    <div className={s.topo}>
      <Link to="/materias" onClick={() => buscar('')}>WebPrez</Link>
      <Link to="/editor">Rascunho local</Link>
      <Botao secundario onClick={() => executar(async () => {
        const { error } = await db().auth.signOut({ scope:'local' })
        if (error) throw error
      }, false)}>Sair</Botao>
    </div>
    {materia && <Link to="/materias" onClick={() => buscar('')}>← Matérias</Link>}
    <h1>{atual?.nome ?? 'Minhas matérias'}</h1>
    {erro && <Aviso>{erro} <button onClick={() => renovar(v => v+1)}>Atualizar</button></Aviso>}
    {ocupado && <p role="status">Carregando…</p>}
    {pronto && (materia && !atual ? <Aviso>Matéria não encontrada.</Aviso> : <>
      <Campo type="search" rotulo={materia ? 'Buscar aula' : 'Buscar por matéria ou aula'} value={busca} onChange={e => buscar(e.target.value)}/>
      <form className={s.criar} onSubmit={criar} key={materia ?? 'materias'}>
        <Campo name="nome" rotulo={materia ? 'Título da aula' : 'Nome da matéria'} required maxLength={150}/>
        {!materia && <Campo rotulo="Cor" type="color" name="cor" defaultValue={getComputedStyle(document.documentElement).getPropertyValue(cores[materias.length % cores.length]).trim()}/>}
        <Botao type="submit" disabled={ocupado}>{materia ? '+ Nova aula' : '+ Nova matéria'}</Botao>
      </form>
      {atual ? <>
        <Barra nome="Arquivos">
          <Campo rotulo="Importar aula (.md)" type="file" accept=".md" disabled={ocupado} onChange={e => {
            const arquivo = e.target.files?.[0]
            e.target.value = ''
            if (!arquivo) return
            if (!/\.md$/i.test(arquivo.name)) return avisar('Escolha um arquivo .md.')
            void executar(async () => {
              await db().from('lessons').insert({ subject_id: materia,
                titulo: arquivo.name.slice(0,-3) || 'Aula importada', markdown: await arquivo.text() }).throwOnError()
              buscar('')
            })
          }}/>
        </Barra>
        {!lista.some(filtrar) && <p>{termo ? 'Nenhuma aula encontrada.' : 'Crie ou importe sua primeira aula.'}</p>}
        {lista.filter(filtrar).map(a => <article key={a.id} className={s.linha}>
          <Link to={`/materias/${materia}/aula/${a.numero}/1`}>{a.numero}. {a.titulo}</Link>
          {controles(a, lista)}
        </article>)}
      </> : <div className={s.grade}>
        {!visiveis.length && <p>{termo ? 'Nenhuma matéria encontrada.' : 'Crie sua primeira matéria.'}</p>}
        {visiveis.map(m => <article key={m.id} style={{borderTopColor:m.cor}}>
          <Link to={'/materias/'+m.id} onClick={() => buscar('')}>{m.nome}</Link>
          <p>Aulas · {aulas.filter(a => a.subject_id === m.id).length}</p>
          {controles(m, materias)}
        </article>)}
      </div>}
    </>)}
  </main>
}
