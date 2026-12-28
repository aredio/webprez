import { useEffect, useRef, useState } from 'react'
import { Botao, Modal } from '../../components'
import { provedores, type Midia, type Provedor } from './provedores'
import { upload } from './upload'
import s from './midia.module.css'

type Resultado = Awaited<ReturnType<Provedor['buscar']>>
type Aba = keyof typeof provedores

export default function MidiaModal({ fechar, inserir }: {
  fechar: () => void
  inserir: (item: Midia, fundo: boolean) => void
}) {
  const [aba, trocar] = useState<Aba>('Imagens')
  const [texto, editar] = useState('')
  const [pagina, ir] = useState(1)
  const [tentativa, repetir] = useState(0)
  const [dados, mostrar] = useState<Resultado>()
  const [erro, avisar] = useState('')
  const [fundo, usarFundo] = useState(false)
  const [ocupado, esperar] = useState(false)
  const operacao = useRef<AbortController | null>(null)
  const provedor = provedores[aba]
  const q = texto.trim()

  useEffect(() => () => operacao.current?.abort(), [])
  useEffect(() => {
    mostrar(undefined)
    avisar('')
    if (!q) return
    const ctrl = new AbortController()
    const tempo = window.setTimeout(async () => {
      try {
        const resultado = await provedor.buscar({ q, pagina }, AbortSignal.any([ctrl.signal, AbortSignal.timeout(15000)]))
        if (!ctrl.signal.aborted) mostrar(resultado)
      } catch {
        if (!ctrl.signal.aborted) avisar('Não foi possível consultar ' + provedor.nome + '. Confira a conexão e a configuração.')
      }
    }, 450)
    return () => { clearTimeout(tempo); ctrl.abort() }
  }, [q, pagina, provedor, tentativa])

  async function escolher(obter: (sinal: AbortSignal) => Promise<Midia>) {
    const ctrl = new AbortController()
    operacao.current = ctrl
    esperar(true)
    avisar('')
    try {
      const midia = await obter(AbortSignal.any([ctrl.signal, AbortSignal.timeout(30000)]))
      if (!ctrl.signal.aborted) inserir(midia, fundo)
    } catch {
      if (!ctrl.signal.aborted) avisar('Não foi possível inserir a mídia. Confira o arquivo, a sessão e a conexão.')
    } finally { esperar(false) }
  }

  return <Modal titulo="Inserir mídia" fechar={fechar}>
    <div className={s.modal}>
      <div className={s.barra}>
        <div className={s.abas} role="group" aria-label="Tipo de mídia">
          {(Object.keys(provedores) as Aba[]).map(nome =>
            <button key={nome} disabled={ocupado} aria-pressed={aba === nome} onClick={() => {
              if (nome !== aba) { trocar(nome); editar(''); ir(1) }
            }}>{nome}</button>)}
        </div>
        <label>Usar como <select value={fundo ? 'fundo' : 'imagem'} disabled={ocupado}
          onChange={e => usarFundo(e.target.value === 'fundo')}>
          <option value="imagem">Imagem no slide</option><option value="fundo">Fundo do slide</option>
        </select></label>
      </div>
      <input autoFocus aria-label={'Pesquisar em ' + provedor.nome} type="search" maxLength={100}
        disabled={ocupado} value={texto} placeholder={provedor.dica}
        onChange={e => { editar(e.target.value); ir(1) }}/>
      <div className={s.barra}>
        <a href={provedor.site} target="_blank" rel="noreferrer">{aba === 'GIFs' ? 'Powered by KLIPY' : 'Imagens do Pixabay'}</a>
        <span>Filtro seguro ativado</span>
      </div>
      {erro && <div role="alert">{erro} <button onClick={() => repetir(n => n+1)}>Tentar novamente</button></div>}
      <div role="status">{ocupado ? 'Inserindo mídia…' : !q ? 'Digite um termo para pesquisar.' :
        erro ? '' : !dados ? 'Buscando…' : !dados.itens.length ? 'Nenhum resultado. Tente outra busca.' : ''}</div>
      {dados && q && <>
        <div className={s.grade}>
          {dados.itens.map((item,i) => <div key={item.id + ':' + i}>
            <button disabled={ocupado} aria-label={'Inserir ' + item.titulo}
              onClick={() => escolher(signal => provedor.inserir(item, {q,pagina},signal))}>
              <img src={item.previa} alt={item.titulo} loading="lazy"/>
            </button>
            {item.fonte ? <a href={item.fonte} target="_blank" rel="noreferrer">{item.credito}</a> : item.credito}
          </div>)}
        </div>
        <div className={s.barra}>
          <Botao secundario disabled={pagina === 1 || ocupado} onClick={() => ir(pagina-1)}>Anterior</Botao>
          Página {pagina}
          <Botao secundario disabled={!dados.mais || ocupado} onClick={() => ir(pagina+1)}>Próxima</Botao>
        </div>
      </>}
      {aba === 'Imagens' && <label className={s.upload}>Imagem própria · JPG, PNG ou WebP até 20 MB
        <input type="file" accept="image/jpeg,image/webp,image/png" disabled={ocupado} onChange={e => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (arquivo) void escolher(() => upload(arquivo))
        }}/>
      </label>}
    </div>
  </Modal>
}
