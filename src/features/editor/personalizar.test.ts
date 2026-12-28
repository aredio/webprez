import { expect, it } from 'vitest'
import { parseMarkdown } from '../parser'
import { colorir, configurarAula, configurarSlide } from './personalizar'

function aplicar(md: string, troca: { from: number; to: number; insert: string } | undefined) {
  if (!troca) throw Error('Alteração ausente')
  return md.slice(0, troca.from) + troca.insert + md.slice(troca.to)
}

const corpo = '# Órbitas 🪐\n\n~~~md\n---\n<!-- slide: fundo=#aaa -->\n~~~\n---\n\n**Terra** e *Lua*\n'

it('lê os mesmos dados por digitação e por alterações sucessivas no painel', () => {
  let md = corpo
  md = aplicar(md, configurarAula(md, 'tema', 'Quadro'))
  md = aplicar(md, configurarAula(md, 'fonte', 'Caladea'))
  md = aplicar(md, configurarAula(md, 'transicao', 'slide'))
  md = aplicar(md, configurarSlide(md, md.length, 'fundo', 'gradiente(#123,#abc)'))
  md = aplicar(md, configurarSlide(md, md.length, 'escurecimento', '35'))
  md = aplicar(md, configurarSlide(md, md.length, 'cor', '#fefefe'))
  md = aplicar(md, configurarSlide(md, md.length, 'transicao', 'zoom'))
  md = aplicar(md, configurarSlide(md, md.length, 'alinhamento', 'centro'))
  const manual = '---\ntema: Quadro\nfonte: Caladea\ntransicao: slide\n---\n' +
    corpo.replace('**Terra**', '<!-- slide: transicao=zoom alinhamento=centro cor=#fefefe escurecimento=35 fundo=gradiente(#123,#abc) -->\n**Terra**')
  const aula = parseMarkdown(md)
  expect(aula).toEqual(parseMarkdown(manual))
  expect(aula.slides[1]).toMatchObject({ gradiente: ['#123','#abc'], cor:'#fefefe', escurecimento:35, transicao:'zoom' })
  expect(aula.slides.map(s => s.html)).toEqual(parseMarkdown(corpo).slides.map(s => s.html))
})

it('preserva aspas, BOM, diretivas desconhecidas, URLs com parâmetros e outros slides', () => {
  const md = '\uFEFF---\ntema: "Claro"\n---\n<!-- slide: extra=abc fundo=#123 -->\n' + corpo
  const url = 'https://example.org/a.jpg?a=1&b=dois'
  let atual = aplicar(md, configurarAula(md, 'tema', 'Escuro'))
  atual = aplicar(atual, configurarSlide(atual, 0, 'fundo', 'imagem(' + url + ')'))
  expect(parseMarkdown(atual).slides[0].imagem).toBe(url)
  atual = aplicar(atual, configurarSlide(atual, 0, 'fundo', '#123'))
  expect(aplicar(atual, configurarAula(atual,'tema','Claro'))).toBe(md)
})

it.each(['', '---\nA', corpo, 'A\n---\n\n---\nB'])('adiciona e remove a diretiva sem alterar o conteúdo %s', md => {
  const pos = md.indexOf('\n\n---\nB') + 1
  const editado = aplicar(md, configurarSlide(md, pos, 'transicao', 'fade'))
  expect(aplicar(editado, configurarSlide(editado, pos, 'transicao', ''))).toBe(md)
})

it('substitui a cor e restaura a seleção sem perder formatação ou o título', () => {
  const md = '# **Terra** e *Lua* '
  const a = colorir(md, 0, md.length, 'azul')!
  const azul = aplicar(md, a.changes)
  expect(parseMarkdown(azul).slides[0].html).toContain('<h1><span class="azul"><strong>Terra</strong> e <em>Lua</em></span></h1>')
  const b = colorir(azul, a.selection.anchor, a.selection.head, 'verde')!
  const verde = aplicar(azul, b.changes)
  expect(verde).toBe('# [**Terra** e *Lua*]{cor=verde} ')
  expect(aplicar(verde, colorir(verde, b.selection.anchor, b.selection.head, '')!.changes)).toBe(md)
})

it.each(['imagem(javascript:alert(1))','imagem(//example.org/a)','gradiente(#fff,url(x))'])('descarta fundo inválido %s', fundo => {
  const [s] = parseMarkdown('<!-- slide: fundo=' + fundo + ' cor=red escurecimento=130 -->\nA').slides
  expect([s.fundo, s.gradiente, s.imagem, s.cor, s.escurecimento].every(v => v === undefined)).toBe(true)
  expect(s.html).toBe('<p>A</p>')
})

it('mantém espaços e diretivas vizinhas ao trocar uma opção', () => {
  const original = '  <!-- slide:   fundo=#abc   teste=x  cor=#fff  -->  \n# Título'
  const novo = aplicar(original, configurarSlide(original, 0, 'cor', '#222'))
  expect(aplicar(novo, configurarSlide(novo, 0, 'cor', '#fff'))).toBe(original)
})

it('a seleção inclui o espaço do cabeçalho sem deslocar o marcador', () => {
  const md = '# Sistema Solar'
  expect(aplicar(md, colorir(md, 1, md.length, 'azul')!.changes)).toBe('# [Sistema Solar]{cor=azul}')
})
