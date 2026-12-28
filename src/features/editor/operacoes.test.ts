import { expect, it } from 'vitest'
import { dividir, parseMarkdown } from '../parser'
import { formatar, indiceAtual, reorganizar } from './operacoes'

const topo = '---\ntema: Quadro\n---\n'
const codigo = '~~~\n---\n~~~'
const texto = topo + codigo + '\n---\n## Fim'

it('sincroniza o cursor ignorando o frontmatter e cercas de código', () => {
  const mapa = dividir(texto)
  expect(mapa.blocos.map(b => b.inicio)).toEqual([topo.length, texto.indexOf('##')])
  expect(indiceAtual(mapa, 0)).toBe(0)
  expect(indiceAtual(mapa, texto.indexOf('##'))).toBe(1)
})

it('move, duplica e exclui mantendo os metadados e o código', () => {
  const mover = reorganizar(texto, 0, 'proximo')!
  expect(mover.changes.insert).toBe(topo + '## Fim\n---\n' + codigo)
  const copia = reorganizar(texto, 0, 'duplicar')!
  expect(parseMarkdown(copia.changes.insert).slides).toHaveLength(3)
  expect(reorganizar(copia.changes.insert, copia.selection.anchor, 'excluir')!.changes.insert).toBe(texto)
})

it('insere e seleciona o título do novo slide', () => {
  const novo = reorganizar(texto, 0, 'novo')!
  expect(novo.changes.insert.slice(novo.selection.anchor, novo.selection.head)).toBe('Novo slide')
  expect(parseMarkdown(novo.changes.insert).slides).toHaveLength(3)
})

it.each(['**', '*', '=='])('aplica e remove %s', marca => {
  const { changes, selection } = formatar('aula', 0, 4, marca)
  expect(changes.insert).toBe(marca + 'aula' + marca)
  expect(formatar(changes.insert, selection.anchor, selection.head, marca).changes.insert).toBe('aula')
})

it('mapeia uma aula com 50 slides e separadores de largura variável', () => {
  const md = Array.from({length: 50}, (_, i) => '# ' + i).join('\n  ---  \n')
  const mapa = dividir(md)
  expect(mapa.blocos).toHaveLength(50)
  mapa.blocos.forEach(({ inicio, texto }, i) => {
    expect(md.slice(inicio, inicio + texto.length)).toBe(texto)
    expect(indiceAtual(mapa, inicio)).toBe(i)
  })
})

it('mantém o cursor no documento só com frontmatter', () => {
  const doc = topo.trimEnd()
  expect(dividir(doc).cabecalho).toBe(doc)
  expect(dividir(doc).blocos[0].inicio).toBe(doc.length)
  expect(reorganizar(doc, doc.length, 'novo')).toBeDefined()
})

it('combina itálico com negrito e remove só o itálico', () => {
  const aplicar = (s: string, i: number) => {
    const {changes:c} = formatar(s,i,i+5,'*')
    return s.slice(0,c.from)+c.insert+s.slice(c.to)
  }
  expect(aplicar('**texto**',2)).toBe('***texto***')
  expect(aplicar('***texto***',3)).toBe('**texto**')
})
