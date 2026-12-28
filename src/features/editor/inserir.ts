import type { Midia } from '../media/provedores'
import { dividir } from '../parser'
import { configurarSlide } from './personalizar'
import { indiceAtual } from './operacoes'

function limpar(valor: string) {
  return valor.replace(/[\r\n"<>\[\]\\]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function trocarFundo(texto: string, cursor: number, valor: string, credito = '') {
  const troca = configurarSlide(texto, cursor, 'fundo', valor)
  if (!troca) return
  const novo = texto.slice(0,troca.from) + troca.insert + texto.slice(troca.to)
  const ajuste = configurarSlide(novo, troca.from, 'credito', encodeURIComponent(credito))
  if (!ajuste) return troca
  const inicio = Math.min(troca.from, ajuste.from)
  const fim = Math.max(troca.from + troca.insert.length, ajuste.to)
  return {
    from: inicio, to: fim + texto.length - novo.length,
    insert: novo.slice(inicio,ajuste.from) + ajuste.insert + novo.slice(ajuste.to,fim),
  }
}

export function inserirMidia(texto: string, cursor: number, midia: Midia, fundo: boolean) {
  const credito = limpar(midia.credito ?? '')
  if (fundo) {
    const changes = trocarFundo(texto, cursor, 'imagem(' + midia.url + ')', credito)!
    return { changes }
  }
  const mapa = dividir(texto)
  const bloco = mapa.blocos[indiceAtual(mapa,cursor)]
  const from = Math.min(bloco.inicio + bloco.texto.length, texto.length)
  const titulo = credito ? ' "' + credito + '"' : ''
  const imagem = '![' + limpar(midia.titulo) + '](<' + midia.url + '>' + titulo + ')'
  const insert = (bloco.texto.trim() ? '\n\n' : from && texto[from-1] !== '\n' ? '\n' : '') + imagem +
    (texto[from] === '-' ? '\n' : '')
  return { changes:{ from, insert }, selection:{ anchor:from + insert.length } }
}
