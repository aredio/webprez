import { dividir } from '../parser'
import { diretiva, paleta } from '../parser/estilo'
import { indiceAtual } from './operacoes'

export type CampoAula = 'tema' | 'fonte' | 'transicao'
export type CampoSlide = 'fonte-tamanho' | 'credito' | 'fundo' | 'cor' | 'alinhamento' | 'transicao' | 'escurecimento'

// O CodeMirror usa LF e posições UTF-16. Só o trecho modificado entra no histórico.
export function configurarAula(texto: string, campo: CampoAula, valor: string) {
  const { cabecalho } = dividir(texto)
  const inicio = texto.startsWith('\uFEFF') ? 1 : 0
  if (cabecalho.length === inicio) {
    return { from: inicio, to: inicio, insert: '---\n' + campo + ': ' + valor + '\n---\n' }
  }
  const linha = [...cabecalho.matchAll(new RegExp('^' + campo + ':[^\\n]*', 'gm'))].at(-1)
  if (!linha) {
    const from = cabecalho.lastIndexOf('---')
    return { from, to: from, insert: campo + ': ' + valor + '\n' }
  }
  const from = linha.index! + campo.length + 1
  const antigo = linha[0].slice(campo.length + 1)
  const aspas = antigo.trim().match(/^(["']).*\1$/)?.[1] ?? ''
  const espaco = antigo.length - antigo.trimStart().length
  return { from: from + espaco + aspas.length,
    to: from + espaco + antigo.trim().length - aspas.length, insert: valor }
}

export function configurarSlide(texto: string, cursor: number, campo: CampoSlide, valor: string) {
  const mapa = dividir(texto)
  const bloco = mapa.blocos[indiceAtual(mapa, cursor)]
  const linha = bloco.texto.match(diretiva)
  const par = campo + '=' + valor
  if (!linha || bloco.texto.slice(0, linha.index).trim()) {
    if (!valor) return
    const from = Math.min(bloco.inicio, texto.length)
    const prefixo = from && texto[from - 1] !== '\n' && texto[from - 1] !== '\uFEFF' ? '\n' : ''
    return { from, to: from, insert: prefixo + '<!-- slide: ' + par + ' -->\n' }
  }
  const inicio = bloco.inicio + linha.index!
  const dados = linha[2]
  const inicioDados = inicio + linha[1].length
  const padrao = new RegExp('(?:^|\\s)' + campo + '=\\S*', 'g')
  const pares = [...dados.matchAll(padrao)]
  if (!pares.length) {
    if (!valor) return
    const from = inicioDados + dados.trimEnd().length
    return { from, to: from, insert: ' ' + par }
  }
  if (!valor && !dados.replace(padrao, '').trim()) {
    const fim = inicio + linha[0].length
    return { from: inicio, to: fim + Number(texto[fim] === '\n'), insert: '' }
  }
  if (!valor) return { from: inicioDados, to: inicioDados + dados.length, insert: dados.replace(padrao, '') }
  const ultimo = pares.at(-1)!
  const from = inicioDados + ultimo.index! + ultimo[0].indexOf('=') + 1
  return { from, to: inicioDados + ultimo.index! + ultimo[0].length, insert: valor }
}

export function colorir(texto: string, de: number, ate: number, cor: keyof typeof paleta | '') {
  if (de === ate || texto.slice(de, ate).includes('\n')) return
  const selecao = texto.slice(de, ate)
  if (!selecao.trim()) return
  const inicioLinha = texto.lastIndexOf('\n', de - 1) + 1
  const linha = texto.slice(inicioLinha).split('\n', 1)[0]
  if (/^\s*(?:<!--|---\s*$|```|~~~)/.test(linha)) return
  const prefixo = de === inicioLinha ? selecao.match(/^\s*(?:#{1,6}|[-*+]|\d+\.|>)\s+/)?.[0] : ''
  de += prefixo?.length || selecao.length - selecao.trimStart().length
  ate -= selecao.length - selecao.trimEnd().length
  if (de >= ate || de < dividir(texto).cabecalho.length) return
  const depois = texto.slice(ate).match(/^\]\{cor=([a-z]+)\}/)
  const marcado = texto[de-1] === '[' && depois && Object.hasOwn(paleta, depois[1])
  let trecho = texto.slice(de, ate)
  const inteiro = trecho.match(/^\[([^\]]+)\]\{cor=([a-z]+)\}$/)
  if (inteiro && Object.hasOwn(paleta, inteiro[2])) trecho = inteiro[1]
  if (trecho.includes(']') || (!cor && !marcado && !inteiro)) return
  const from = marcado ? de - 1 : de
  const to = marcado ? ate + depois[0].length : ate
  const anchor = from + Number(!!cor)
  return {
    changes: { from, to, insert: cor ? '[' + trecho + ']{cor=' + cor + '}' : trecho },
    selection: { anchor, head: anchor + trecho.length },
  }
}
