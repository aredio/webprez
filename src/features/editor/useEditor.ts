import { alterarImagem, type Ajuste } from '../parser/imagens'
import { useEffect, useRef, useState } from 'react'
import type { EditorView } from '@codemirror/view'
import { isolateHistory, undo, undoDepth } from '@codemirror/commands'
import { dividir, parseMarkdown, renderSlide, type Aula } from '../parser'
import { indiceAtual, reorganizar, type Acao } from './operacoes'
import { aplicar, montar } from './codigo'
import type { Documento } from '../library/Abrir'
import { configurarAula, configurarSlide, colorir, type CampoAula, type CampoSlide } from './personalizar'
import type { paleta } from '../parser/estilo'
import { inserirMidia, trocarFundo } from './inserir'
import type { Midia } from '../media/provedores'
import { exemplo } from './exemplo'

const chave = 'webprez.rascunho'
function recuperar() {
  try {
    const salvo = localStorage.getItem(chave)
    return { texto: salvo ?? exemplo, estado: salvo === null ? 'Exemplo' : 'Salvo neste dispositivo' }
  } catch {
    return { texto: exemplo, estado: 'Armazenamento indisponível' }
  }
}

function selecionar(v: EditorView, i: number) {
  const blocos = dividir(v.state.doc.toString()).blocos
  v.dispatch({ selection: { anchor: blocos[Math.min(i, blocos.length - 1)].inicio }, scrollIntoView: true })
}

export function useEditor(documento?: Documento) {
  const [inicial] = useState<Documento | ReturnType<typeof recuperar>>(() => documento ?? recuperar())
  const [estado, status] = useState(inicial.estado)
  const [aula, atualizar] = useState(() => parseMarkdown(inicial.texto))
  const [show, exibir] = useState<Aula | null>(() => /^#slide-\d+$/.test(location.hash) ? aula : null)
  const [primeiro] = useState(() => {
    const slide = Number(location.pathname.split('/').at(-1))
    return documento && Number.isSafeInteger(slide) && slide > 0 ? Math.min(slide, aula.slides.length) - 1 : 0
  })
  const [indice, mudar] = useState(primeiro)
  const [medicao, medir] = useState({percentual:100, excesso:false})
  const [podeDesfazer, permitir] = useState(false)
  const [erro, avisar] = useState(false)
  const [selecao, selecionarTexto] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)

  function apresentar(v: EditorView) {
    const texto = v.state.doc.toString()
    try {
      const resultado = parseMarkdown(texto)
      const i = indiceAtual(dividir(texto), v.state.selection.main.head)
      history.replaceState(history.state, '', '#slide-' + (i + 1))
      exibir(resultado)
    } catch { avisar(true) }
    return true
  }

  useEffect(() => {
    let texto = inicial.texto
    let mapa = dividir(texto)
    let cache = new Map<string, Aula['slides'][number]>()
    let pendente = false
    let salvarId = 0
    let previaId = 0
    const titulo = document.title
    document.title = 'Editor · WebPrez'

    function salvar() {
      if ('salvar' in inicial) return inicial.salvar()
      if (!pendente) return
      try {
        localStorage.setItem(chave, texto)
        pendente = false
        status('Salvo neste dispositivo')
      } catch { status('Erro ao salvar neste dispositivo') }
    }

    function previa() {
      try {
        const novos = new Map<string, Aula['slides'][number]>()
        const slides = mapa.blocos.map(b => {
          const slide = cache.get(b.texto) ?? renderSlide(b.texto)
          novos.set(b.texto, slide)
          return slide
        })
        cache = novos
        atualizar({ metadados: mapa.metadados, slides })
        avisar(false)
      } catch { avisar(true) }
    }

    view.current = montar(caixa.current!, texto, (v, mudou, painel) => {
      const {from, to} = v.state.selection.main
      selecionarTexto(from !== to && v.state.doc.lineAt(from).number === v.state.doc.lineAt(to).number)
      if (mudou) {
        texto = v.state.doc.toString()
        mapa = dividir(texto)
        if ('alterar' in inicial) inicial.alterar(texto)
        else {
          pendente = true
          status('Salvando…')
          clearTimeout(salvarId)
          salvarId = window.setTimeout(salvar, 300)
        }
        permitir(undoDepth(v.state) > 0)
        clearTimeout(previaId)
        if (painel) previa()
        else previaId = window.setTimeout(previa, 120)
      }
      mudar(indiceAtual(mapa, v.state.selection.main.head))
    }, apresentar)
    if ('materia' in inicial) selecionar(view.current, primeiro)
    mapa.blocos.forEach((b, i) => cache.set(b.texto, aula.slides[i]))
    window.addEventListener('pagehide', salvar)
    document.addEventListener('visibilitychange', salvar)
    return () => {
      clearTimeout(salvarId)
      clearTimeout(previaId)
      salvar()
      window.removeEventListener('pagehide', salvar)
      document.removeEventListener('visibilitychange', salvar)
      view.current?.destroy()
      document.title = titulo
    }
  }, [inicial, primeiro])

  useEffect(() => {
    if ('materia' in inicial && !show) {
      history.replaceState(history.state, '', location.pathname.replace(/[^/]+$/, String(indice + 1)))
    }
  }, [indice, inicial, show])

  function agir(acao: Acao) {
    const v = view.current!
    if (acao === 'excluir' && !confirm('Excluir o slide atual?')) return
    const spec = reorganizar(v.state.doc.toString(), v.state.selection.main.head, acao)
    if (spec) v.dispatch({ ...spec, scrollIntoView: true })
    v.focus()
  }

  function voltar() {
    const i = Number(location.hash.slice(7)) - 1
    history.replaceState(history.state, '', location.pathname)
    exibir(null)
    if (i >= 0 && i !== indice) selecionar(view.current!, i)
    requestAnimationFrame(() => view.current?.focus())
  }

  return {
    selecao,
    inserir(item: Midia, fundo: boolean) {
      const v = view.current!
      const spec = inserirMidia(v.state.doc.toString(), v.state.selection.main.head, item, fundo)
      v.dispatch({ ...spec, userEvent:'painel', scrollIntoView:true })
    },
    ajustarImagem(n:number, ajuste:Ajuste) {
      const v = view.current!
      const doc = v.state.doc.toString()
      const bloco = dividir(doc).blocos[indice]
      if (!bloco) return
      const slide = renderSlide(bloco.texto)
      const imagem = slide.imagens?.[n]
      if (!imagem || slide.html !== aula.slides[indice]?.html) return
      const changes = alterarImagem(bloco.inicio,imagem,ajuste)
      if (doc.slice(changes.from,changes.to) !== changes.insert)
        v.dispatch({changes, userEvent:'painel', annotations:isolateHistory.of('full')})
    },
    configurarAula(campo: CampoAula, valor: string) {
      const v = view.current!
      v.dispatch({ changes: configurarAula(v.state.doc.toString(), campo, valor), userEvent: 'painel' })
    },
    configurarSlide(campo: CampoSlide, valor: string) {
      const v = view.current!
      const texto = v.state.doc.toString()
      const cursor = v.state.selection.main.head
      const changes = campo === 'fundo' ? trocarFundo(texto, cursor, valor) : configurarSlide(texto, cursor, campo, valor)
      if (changes) v.dispatch({ changes, userEvent: 'painel' })
    },
    colorir(cor: keyof typeof paleta | '') {
      const v = view.current!
      const { from, to } = v.state.selection.main
      const spec = colorir(v.state.doc.toString(), from, to, cor)
      if (spec) v.dispatch({ ...spec, userEvent: 'painel' })
      return !!spec
    },
    texto: () => view.current!.state.doc.toString(),
    medicao, medir,
    estado: documento?.estado ?? estado, aula, show, indice: Math.min(indice, aula.slides.length - 1), podeDesfazer,
    erro, caixa, agir, voltar,
    apresentar: () => apresentar(view.current!),
    formatar: (marca: string) => aplicar(view.current!, marca),
    desfazer: () => { undo(view.current!); view.current!.focus() },
    selecionar: (i: number) => { selecionar(view.current!, i); view.current!.focus() },
  }
}
