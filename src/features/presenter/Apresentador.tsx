import { memo, useEffect, useRef, useState } from 'react'
import Reveal from 'reveal.js'
import './reveal.css'
import type { Aula } from '../parser'
import s from './demo.module.css'

import { Folha } from './Folha'

const Slides = memo(function Slides({ aula, ativo, token }: { aula: Aula; ativo: number; token?: string }) {
  return <div className="slides">
    {aula.slides.map((slide, i) =>
      <section key={i} data-transition={slide.transicao}>
        <Folha token={token} slide={slide} ativo={i === ativo} />
      </section>)}
  </div>
})

export function Apresentador({ aula, voltar, token }: { aula: Aula } & (
  { voltar: () => void; token?: never } | { token: string; voltar?: never }
)) {
  const palco = useRef<HTMLDivElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const api = useRef<InstanceType<typeof Reveal> | null>(null)
  const [atual, mudar] = useState(0)
  const [excesso, sinalizar] = useState(false)
  const [geral, verGeral] = useState(false)
  const [preto, apagar] = useState(false)
  const [erro, informar] = useState('')
  const [pronto, iniciar] = useState(false)
  const total = aula.slides.length

  async function telaCheia() {
    informar('')
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await palco.current!.requestFullscreen()
    } catch { informar('Tela cheia indisponível neste navegador.') }
  }

  useEffect(() => {
    let ativo = true
    let quadro = 0
    const elemento = raiz.current!
    const indice = () => {
      const valor = token ? location.pathname.match(/\/a\/[^/]+\/(\d+)\/?$/)?.[1]
        : location.hash.match(/^#slide-(\d+)$/)?.[1]
      return Math.min(total, Math.max(1, Number(valor) || 1)) - 1
    }
    function endereco(n: number) {
      const caminho = location.pathname.startsWith('/materias/')
        ? location.pathname.replace(/[^/]+$/, String(n + 1)) : location.pathname
      const url = token ? '/a/' + token + '/' + (n + 1) : caminho + '#slide-' + (n + 1)
      history.replaceState(history.state, '', url)
    }
    // Limpa parâmetros antes de o reveal ler a configuração.
    endereco(indice())
    const deck = new Reveal(elemento, {
      embedded: true, width: 1280, height: 720, margin: 0, maxScale: 8,
      center: false, controls: false, progress: false, keyboard: false, touch: true,
      hash: false, respondToHashChanges: false, postMessage: false, scrollActivationWidth: 0,
      transition: aula.metadados.transicao, transitionSpeed: 'fast',
    })
    function medir() {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(() => {
        const folha = deck.getCurrentSlide()?.firstElementChild
        if (folha) sinalizar(folha.firstElementChild?.getAttribute('data-excesso') === 'true')
      })
    }
    const observador = new MutationObserver(medir)
    function atualizar() {
      const n = deck.getIndices().h
      mudar(n)
      informar('')
      endereco(n)
      observador.disconnect()
      const conteudo = deck.getCurrentSlide()?.querySelector('.' + s.conteudo)
      if (conteudo) observador.observe(conteudo, {attributes:true, attributeFilter:['data-excesso']})
      medir()
    }
    function ir() { deck.slide(indice()) }
    function tecla(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const k = e.key.toLowerCase()
      if (deck.isPaused()) {
        if (['b','escape','.'].includes(k)) deck.togglePause(false)
        return
      }
      if (k === ' ' && e.target instanceof HTMLButtonElement) return
      if (['arrowright','arrowdown','pagedown',' '].includes(k)) deck.next()
      else if (['arrowleft','arrowup','pageup'].includes(k)) deck.prev()
      else if (k === 'home') deck.slide(0)
      else if (k === 'end') deck.slide(total - 1)
      else if (k === 'o') deck.toggleOverview()
      else if (k === 'escape') deck.toggleOverview(false)
      else if (k === 'b' || k === '.') deck.togglePause()
      else if (k === 'f') void telaCheia()
      else return
      e.preventDefault()
    }
    // Evita inicializar a instância descartada pelo StrictMode.
    queueMicrotask(async () => {
      if (!ativo) return
      try {
        await deck.initialize()
        if (!ativo) return
        api.current = deck
        ir()
        atualizar()
        deck.on('slidechanged', atualizar)
        deck.on('overviewshown', () => verGeral(true))
        deck.on('overviewhidden', () => verGeral(false))
        deck.on('paused', () => apagar(true))
        deck.on('resumed', () => apagar(false))
        window.addEventListener('keydown', tecla)
        window.addEventListener('hashchange', ir)
        elemento.addEventListener('load', medir, true)
        iniciar(true)
        palco.current?.focus()
      } catch { if (ativo) informar('Não foi possível iniciar a apresentação.') }
    })
    return () => {
      ativo = false
      window.removeEventListener('keydown', tecla)
      window.removeEventListener('hashchange', ir)
      elemento.removeEventListener('load', medir, true)
      observador.disconnect()
      cancelAnimationFrame(quadro)
      if (api.current) deck.destroy()
      api.current = null
    }
  }, [aula, total, token])

  return <div ref={palco} tabIndex={-1} className={s.palco} data-tema={aula.metadados.tema}
    data-fonte={aula.metadados.fonte}>
    <div ref={raiz} className={'reveal ' + s.deck}><Slides token={token} aula={aula} ativo={pronto && !geral && !preto ? atual : -1}/></div>
    <div className={s.controles} inert={preto} role="group" aria-label="Apresentação">
      {voltar && <button onClick={voltar}>Editar</button>}
      <button aria-label="Slide anterior" disabled={!atual} onClick={() => api.current?.prev()}>←</button>
      <span aria-live="polite">{pronto ? `${atual + 1} / ${total}` : 'Carregando…'}</span>
      <button aria-label="Próximo slide" disabled={atual >= total - 1} onClick={() => api.current?.next()}>→</button>
      <button onClick={() => api.current?.toggleOverview()}>Visão geral (O)</button>
      <button onClick={() => api.current?.togglePause()}>Tela preta (B)</button>
      <button onClick={telaCheia}>Tela cheia (F)</button>
    </div>
    {(excesso || erro) && <div role="alert" className={s.alerta}>{erro || 'Parte do conteúdo ultrapassa o slide.'}</div>}
    {preto && <button autoFocus className={s.preto} aria-label="Retomar apresentação" onClick={() => api.current?.togglePause(false)} />}
  </div>
}
