import { dividir } from '../parser'

export type Acao = 'novo' | 'duplicar' | 'anterior' | 'proximo' | 'excluir'

export function indiceAtual({ blocos }: ReturnType<typeof dividir>, cursor: number) {
  let i = blocos.length - 1
  while (i > 0 && blocos[i].inicio > cursor) i--
  return i
}

export function reorganizar(texto: string, cursor: number, acao: Acao) {
  const mapa = dividir(texto)
  const i = indiceAtual(mapa, cursor)
  const partes = mapa.blocos.map(b => b.texto)
  let alvo = i
  if (acao === 'novo' || acao === 'duplicar') {
    alvo++
    partes.splice(alvo, 0, acao === 'novo' ? '# Novo slide' : partes[i])
  } else if (acao === 'excluir') {
    partes.splice(i, 1)
    alvo = Math.max(0, Math.min(i, partes.length - 1))
  } else {
    alvo += acao === 'anterior' ? -1 : 1
    if (alvo < 0 || alvo >= partes.length) return
    partes.splice(alvo, 0, ...partes.splice(i, 1))
  }
  const topo = mapa.cabecalho
  const quebra = topo.trim() && !topo.endsWith('\n') && partes.length > 1 ? '\n' : ''
  const insert = topo + quebra + partes.join('\n---\n')
  const inicio = dividir(insert).blocos[alvo]?.inicio
  if (inicio === undefined) return
  const selection = acao === 'novo' ? { anchor: inicio + 2, head: inicio + 12 } : { anchor: inicio }
  return { changes: { from: 0, to: texto.length, insert }, selection }
}

export function formatar(texto: string, from: number, to: number, marca: string) {
  const trecho = texto.slice(from, to) || 'texto'
  const n = marca.length
  const simples = marca !== '*' || (
    (texto.slice(0, from).match(/\*+$/)?.[0].length ?? 0) % 2 === 1 &&
    (texto.slice(to).match(/^\*+/)?.[0].length ?? 0) % 2 === 1)
  const remover = simples && from >= n && texto.slice(from - n, from) === marca && texto.slice(to, to + n) === marca
  const anchor = remover ? from - n : from + n
  return {
    changes: remover ? { from: from - n, to: to + n, insert: trecho }
      : { from, to, insert: marca + trecho + marca },
    selection: { anchor, head: anchor + trecho.length },
  }
}
