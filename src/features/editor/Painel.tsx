import { caminhoPrivado } from '../../lib/arquivosPrivados'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { efeitos, fontes, imagem, paleta, temas } from '../parser/estilo'
import { fundoEscuro } from '../presenter/Folha'
import type { useEditor } from './useEditor'
import s from './painel.module.css'

type Editor = ReturnType<typeof useEditor>
type Slide = Editor['aula']['slides'][number]

function Cor({ nome, valor, mudar }: { nome: string; valor: string; mudar: (cor: string) => void }) {
  const hex = valor.length === 4 ? valor.replace(/[a-f\d]/gi, '$&$&') : valor
  if (!valor) return null
  return <label className={s.cor}>{nome}
    <input type="color" value={hex} onChange={e => mudar(e.target.value)}/>
  </label>
}

function Transicao({ valor, mudar, herdar }: { herdar?: boolean; valor?: string; mudar: (valor: string) => void }) {
  return <label>Transição
    <select value={valor ?? ''} onChange={e => mudar(e.target.value)}>
      {herdar ? <option value="">Da aula</option> : null}
      {valor && !Object.hasOwn(efeitos, valor) && <option value={valor}>{valor}</option>}
      {Object.entries(efeitos).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
    </select>
  </label>
}

function Fundo({ slide, mudar }: { slide: Slide; mudar: Editor['configurarSlide'] }) {
  const [foto, abrir] = useState(false)
  useEffect(() => { abrir(false) }, [slide.fundo, slide.gradiente?.join(','), slide.imagem])
  const [erro, avisar] = useState(false)
  const [carga, indicar] = useState('')
  useEffect(() => {
    if (!slide.imagem || caminhoPrivado(slide.imagem)) { indicar(''); return }
    const img = new Image()
    indicar('Carregando imagem…')
    img.onload = () => indicar('')
    img.onerror = () => indicar('Não foi possível carregar a imagem.')
    img.src = slide.imagem
    return () => { img.onload = img.onerror = null }
  }, [slide.imagem])
  const tipo = foto || slide.imagem ? 'imagem' : slide.gradiente ? 'gradiente' : slide.fundo ? 'cor' : ''
  function gradiente(a: string, b: string) {
    mudar('fundo', 'gradiente(' + a + ',' + b + ')')
  }
  return <>
    <label>Fundo
      <select value={tipo} onChange={e => {
        const escolha = e.target.value
        abrir(escolha === 'imagem')
        avisar(false)
        const tokens = getComputedStyle(e.target)
        const base = slide.fundo ?? tokens.getPropertyValue('--base').trim()
        if (escolha === 'gradiente') gradiente(base, tokens.getPropertyValue('--sol').trim())
        else if (escolha !== 'imagem') mudar('fundo', escolha ? base : '')
      }}>
        <option value="">Do tema</option><option value="cor">Cor</option>
        <option value="gradiente">Gradiente</option><option value="imagem">Imagem</option>
      </select>
    </label>
    {tipo === 'cor' && <Cor nome="Cor de fundo" valor={slide.fundo!} mudar={v => mudar('fundo',v)}/>}
    {tipo === 'gradiente' && slide.gradiente && <div className={s.dupla}>
      <Cor nome="Início" valor={slide.gradiente[0]} mudar={v => gradiente(v, slide.gradiente![1])}/>
      <Cor nome="Fim" valor={slide.gradiente[1]} mudar={v => gradiente(slide.gradiente![0], v)}/>
    </div>}
    {tipo === 'imagem' && <form onSubmit={e => {
      e.preventDefault()
      const url = imagem(String(new FormData(e.currentTarget).get('url')).trim())
      avisar(!url)
      if (url) {
        abrir(false)
        mudar('fundo', 'imagem(' + url + ')')
      }
    }}>
      <label>Endereço da imagem
        <input key={slide.imagem} name="url" defaultValue={slide.imagem} placeholder="https://…" required/>
      </label>
      <button type="submit">Aplicar imagem</button>
      {slide.imagem && carga && <p role="status">{carga}</p>}
      {erro && <p role="alert">Use HTTPS ou um caminho iniciado por /.</p>}
    </form>}
    <label>Escurecimento · {slide.escurecimento ?? 0}%
      <input type="range" min="0" max="100" value={slide.escurecimento ?? 0}
        onChange={e => mudar('escurecimento', e.target.value === '0' ? '' : e.target.value)}/>
    </label>
  </>
}

export function Painel({ editor, fechar }: { editor: Editor; fechar: () => void }) {
  const { metadados, slides } = editor.aula
  const slide = slides[editor.indice]
  const { configurarAula, configurarSlide } = editor
  const [aviso, avisar] = useState(false)
  const painel = useRef<HTMLElement>(null)
  const [automatica, definir] = useState('')
  const escuro = fundoEscuro(slide)
  useLayoutEffect(() => {
    const token = escuro === undefined ? '--tinta' : escuro ? '--papel' : '--preto'
    definir(getComputedStyle(painel.current!).getPropertyValue(token).trim())
  }, [metadados.tema, escuro])
  return <aside ref={painel} className={s.painel} data-tema={metadados.tema} aria-label="Personalização">
    <div className={s.titulo}><strong>Personalizar</strong>
      <button aria-label="Fechar painel" onClick={fechar}>×</button>
    </div>
    <fieldset>
      <legend>Aula inteira</legend>
      <div className={s.dupla}>
        <label>Tema<select value={metadados.tema} onChange={e => configurarAula('tema', e.target.value)}>
          {temas.map(t => <option key={t}>{t}</option>)}
        </select></label>
        <label>Fonte<select value={metadados.fonte} onChange={e => configurarAula('fonte', e.target.value)}>
          {fontes.map(f => <option key={f}>{f}</option>)}
        </select></label>
      </div>
      <Transicao valor={metadados.transicao} mudar={v => configurarAula('transicao', v)}/>
    </fieldset>
    <fieldset>
      <legend>Texto selecionado</legend>
      <div className={s.paleta}>
        {Object.entries(paleta).map(([id, nome]) =>
          <button key={id} disabled={!editor.selecao} aria-label={nome} title={nome}
            style={{backgroundColor:'var(--' + id + ')'}}
            onClick={() => avisar(!editor.colorir(id as keyof typeof paleta))}/>)}
        <button title="Remover cor" aria-label="Remover cor" disabled={!editor.selecao}
          onClick={() => avisar(!editor.colorir(''))}>×</button>
      </div>
      {!editor.selecao ? <p>Selecione um trecho em uma linha.</p> :
        aviso && <p role="status">Selecione apenas o texto a colorir.</p>}
    </fieldset>
    <fieldset>
      <legend>Slide {editor.indice + 1}</legend>
      <label>Tamanho da fonte · {editor.medicao.percentual}%
        <select value={slide.fonteTamanho === undefined ? 'auto' : 'manual'}
          onChange={e => configurarSlide('fonte-tamanho', e.target.value === 'auto' ? '' : editor.medicao.percentual + '%')}>
          <option value="auto">Automático</option><option value="manual">Manual</option>
        </select>
      </label>
      {slide.fonteTamanho !== undefined && <div className={s.dupla}>
        <input aria-label="Escala da fonte" type="range" min="50" max="200" value={slide.fonteTamanho}
          onChange={e => configurarSlide('fonte-tamanho', e.target.value + '%')}/>
        <input aria-label="Fonte em porcentagem" type="number" min="50" max="200"
          key={editor.indice + ':' + slide.fonteTamanho} defaultValue={slide.fonteTamanho}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}
          onBlur={e => {
            const valor = e.target.valueAsNumber
            e.target.value = String(Number.isInteger(valor) ? Math.max(50, Math.min(200, valor)) : slide.fonteTamanho)
            if (e.target.valueAsNumber !== slide.fonteTamanho) configurarSlide('fonte-tamanho', e.target.value + '%')
          }}/>
      </div>}
      {editor.medicao.excesso && <p role="status">O conteúdo não cabe em {editor.medicao.percentual}%. Divida o slide.</p>}
      <div className={s.dupla}>
        <label>Alinhamento<select value={slide.alinhamento} onChange={e =>
          configurarSlide('alinhamento', e.target.value === 'center' ? 'centro' : e.target.value === 'right' ? 'direita' : 'esquerda')}>
          <option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option>
        </select></label>
        <Transicao herdar valor={slide.transicao} mudar={v => configurarSlide('transicao', v)}/>
      </div>
      <div className={s.dupla}>
        <Cor nome="Cor do texto" valor={slide.cor ?? automatica}
          mudar={v => configurarSlide('cor', v)}/>
        <button disabled={!slide.cor} onClick={() => configurarSlide('cor','')}>Automática</button>
      </div>
      <Fundo key={editor.indice} slide={slide} mudar={configurarSlide}/>
    </fieldset>
  </aside>
}
