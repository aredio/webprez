import { imagensDoSlide, type Imagem } from './imagens'
import { caminhoPrivado } from '../../lib/arquivosPrivados'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import sanitize, { defaultSchema } from 'rehype-sanitize'
import stringify from 'rehype-stringify'
import type { Element, Root, ElementContent } from 'hast'

import { temas, fontes, alinhamentos, diretiva, aparencia, paleta, tamanhoFonte } from './estilo'
const transicoes = ['none', 'fade', 'slide', 'convex', 'concave', 'zoom'] as const
function opcao<T extends string>(lista: readonly T[], valor?: string) {
  return lista.find(item => item.toLowerCase() === valor?.toLowerCase())
}

function video(valor: string) {
  try {
    const url = new URL(valor)
    if (url.protocol !== 'https:') return
    const host = url.host.replace(/^www\./, '')
    const path = url.pathname
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = path.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1]
      if (id) return 'https://player.vimeo.com/video/' + id
    }
    let id
    if (host === 'youtu.be') id = path.slice(1)
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      id = path === '/watch' ? url.searchParams.get('v') : path.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1]
    }
    if (id && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id
  } catch { return }
}

function formatar(node: Root | Element, creditos: Set<string>) {
  if (node.type === 'element' && node.tagName === 'img') {
    const url = String(node.properties.src)
    const caminho = caminhoPrivado(url)
    if (caminho) {
      delete node.properties.src
      node.properties.dataArquivo = caminho
    }
    const titulo = String(node.properties.title ?? '')
    if (/^(Pixabay|KLIPY)( · |$)/.test(titulo)) creditos.add(titulo)
    else if (/^https:\/\/static[12]?\.klipy\.com\//.test(url)) creditos.add('KLIPY')
  }
  if (node.type === 'element' && ['code', 'pre'].includes(node.tagName)) return
  const filhos: ElementContent[] = []
  let abertura = -1
  let marca = -1
  for (const filho of node.children) {
    if (filho.type === 'doctype') continue
    if (filho.type === 'element') formatar(filho, creditos)
    if (filho.type !== 'text') {
      filhos.push(filho)
      continue
    }
    let inicio = 0
    const texto = filho.value
    for (const m of texto.matchAll(/(==)|@video\(([^)\s]+)\)|\[|\]\{cor=([a-z]+)\}|\]|\n/g)) {
      const trecho = texto.slice(inicio, m.index)
      if (trecho) filhos.push({ type: 'text', value: trecho })
      inicio = m.index + m[0].length
      const src = m[2] && video(m[2])
      if (src) {
        filhos.push({ type: 'element', tagName: 'iframe', properties: { dataPlayerSrc:src, title: 'Vídeo da aula', allowFullScreen: true }, children: [] })
      } else if (m[1]) {
        if (marca >= 0 && filhos.length > marca + 1) {
          if (abertura > marca) abertura = -1
          const children = filhos.splice(marca).slice(1)
          filhos.push({ type:'element', tagName:'mark', properties:{}, children })
          marca = -1
        } else {
          marca = filhos.length
          filhos.push({ type:'text', value:m[0] })
        }
      } else if (m[3] && Object.hasOwn(paleta, m[3]) && abertura >= 0 && filhos.length > abertura + 1) {
        // Uma seleção pode envolver nós de ênfase e negrito gerados pelo remark.
        if (marca > abertura) marca = -1
        const children = filhos.splice(abertura).slice(1)
        filhos.push({ type: 'element', tagName: 'span', properties: { className: [m[3]] }, children })
        abertura = -1
      } else {
        if (m[0] === '\n') marca = -1
        if (m[0] === '[') abertura = filhos.length
        else if (!m[2]) abertura = -1
        filhos.push({ type: 'text', value: m[0] })
      }
    }
    if (inicio < texto.length) filhos.push({ type: 'text', value: texto.slice(inicio) })
  }
  node.children = filhos
}

// remark-rehype descarta HTML bruto. Só o conversor acima cria iframes.
const render = unified().use(remarkParse).use(remarkRehype)
  .use(() => (root: Root, file) => {
    const creditos = new Set<string>()
    file.data.imagens = imagensDoSlide(root, String(file.value))
    formatar(root, creditos)
    file.data.creditos = creditos
  })
  .use(sanitize, {
    ...defaultSchema,
    tagNames: [...defaultSchema.tagNames!, 'mark', 'iframe'],
    attributes: { ...defaultSchema.attributes, span: [['className', ...Object.keys(paleta)]],
      img: [...(defaultSchema.attributes?.img ?? []), 'dataArquivo'],
      iframe: ['dataPlayerSrc', 'title', 'allowFullScreen'] },
    protocols: { ...defaultSchema.protocols, src: ['https', 'http'] },
  }).use(() => (root: Root, file) => {
    const midias = new Set<string>()
    function coletar(node: Root | Element) {
      if (node.type === 'element' && node.tagName === 'img' && typeof node.properties.dataArquivo === 'string')
        midias.add(node.properties.dataArquivo)
      for (const filho of node.children) if (filho.type === 'element') coletar(filho)
    }
    coletar(root)
    file.data.midias = midias
  }).use(stringify)

function separar(linhas: string[], inicio: number) {
  const inicios = [inicio]
  let posicao = inicio
  const blocos: string[][] = [[]]
  let cerca: string | undefined
  for (const linha of linhas) {
    posicao += linha.length + 1
    const marcador = linha.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (cerca) {
      if (marcador && marcador[1].startsWith(cerca) && !marcador[2].trim()) cerca = undefined
    } else if (/^ {0,3}---\s*$/.test(linha)) {
      inicios.push(posicao)
      blocos.push([])
      continue
    } else if (marcador && !(marcador[1][0] === '`' && marcador[2].includes('`'))) {
      cerca = marcador[1]
    }
    blocos.at(-1)!.push(linha)
  }
  return blocos.map((linhas, i) => ({
    inicio: Math.min(inicios[i], Math.max(0, posicao - 1)),
    texto: linhas.join('\n'),
  }))
}

export function renderSlide(texto: string) {
  const linhas = texto.split('\n')
  const primeira = linhas.findIndex(linha => linha.trim())
  const instrucao = linhas[primeira]?.match(diretiva)
  const dados = new Map<string, string>()
  if (instrucao || /^\s*<!--\s*slide:/.test(linhas[primeira] ?? '')) {
    linhas[primeira] = ' '.repeat(linhas[primeira].length)
    for (const par of (instrucao?.[2] ?? '').split(/\s+/)) {
      const igual = par.indexOf('=')
      if (igual > 0) dados.set(par.slice(0, igual), par.slice(igual + 1))
    }
  }
  const chave = dados.get('alinhamento')
  const estilo = aparencia(dados)
  const arquivo = render.processSync(linhas.join('\n'))
  const imagens = arquivo.data.imagens as Imagem[]
  const fontes = arquivo.data.creditos as Set<string>
  const midias = arquivo.data.midias as Set<string>
  const fundo = caminhoPrivado(estilo.imagem)
  if (fundo) midias.add(fundo)
  if (estilo.imagem) {
    let credito = ''
    try { credito = decodeURIComponent(dados.get('credito') ?? '') } catch { credito = '' }
    if (credito) fontes.add(credito)
    else if (/^https:\/\/static[12]?\.klipy\.com\//.test(estilo.imagem)) fontes.add('KLIPY')
  }
  return {
    ...estilo,
    fonteTamanho:tamanhoFonte(dados.get('fonte-tamanho') ?? ''),
    imagens: imagens.length ? imagens : undefined,
    midias: midias.size ? [...midias] : undefined,
    creditos: fontes.size ? [...fontes] : undefined,
    alinhamento: chave && Object.hasOwn(alinhamentos, chave) ? alinhamentos[chave as keyof typeof alinhamentos] : 'left' as const,
    transicao: opcao(transicoes, dados.get('transicao')),
    html: String(arquivo),
  }
}

export function dividir(texto: string) {
  let cabecalho = texto.startsWith("\uFEFF") ? "\uFEFF" : ""
  const linhas = texto.replace(/^\uFEFF/, '').split(/\r\n?|\n/)
  const campos = new Map<string, string>()
  if (linhas[0]?.trimEnd() === '---') {
    const fim = linhas.findIndex((linha, i) => i > 0 && linha.trimEnd() === '---')
    const topo = linhas.slice(1, fim)
    if (fim > 1 && topo.some(l => l.trim()) && topo.every(l => !l.trim() || /^(tema|fonte|transicao):/.test(l))) {
      for (const linha of topo) {
        const [nome, valor] = linha.split(':')
        campos.set(nome, valor?.trim().replace(/^['"]|['"]$/g, ''))
      }
      cabecalho += linhas.splice(0, fim + 1).join('\n')
      if (linhas.length) cabecalho += '\n'
      else linhas.push('')
    }
  }
  const metadados = {
    tema: opcao(temas, campos.get('tema')) ?? 'Claro',
    fonte: opcao(fontes, campos.get('fonte')) ?? 'Montserrat',
    transicao: opcao(transicoes, campos.get('transicao')) ?? 'none',
  }
  return { metadados, cabecalho, blocos: separar(linhas, cabecalho.length) }
}

export function parseMarkdown(texto: string) {
  const { metadados, blocos } = dividir(texto)
  return { metadados, slides: blocos.map(b => renderSlide(b.texto)) }
}

export type Aula = ReturnType<typeof parseMarkdown>

export function midiasPublicadas(texto: string) {
  return [...new Set(parseMarkdown(texto).slides.flatMap(slide => slide.midias ?? []))]
}
