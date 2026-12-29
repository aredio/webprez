import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parseMarkdown } from '.'

const texto = readFileSync('README.md','utf8')
const exemplos = [...texto.matchAll(/^```markdown\n([\s\S]*?)\n```$/gm)]
  .map(([,md]) => parseMarkdown(md))
const slide = (exemplo:number, indice=0) => exemplos[exemplo-1].slides[indice]

it('lê todos os exemplos do manual, sem criar slides vazios', () => {
  expect(exemplos.map(a => a.slides.length)).toEqual([2,2,2,2,1,1,1,1,1,2,1,1,2,2,6,2,1,6])
  for (const aula of exemplos) for (const s of aula.slides) expect(s.html.trim()).not.toBe('')
  expect(exemplos[0].metadados).toEqual({tema:'Claro',fonte:'Montserrat',transicao:'none'})
  expect(exemplos[1].metadados).toEqual({tema:'Quadro',fonte:'Caladea',transicao:'fade'})
  expect(slide(3).html).toContain('<p>Material necessário</p>')
})

it('confere a formatação e os sinais literais', () => {
  expect(slide(4).html).toMatch(/<h1>.*<h2>.*<ul>/s)
  expect(slide(4,1).html).toMatch(/<h3>.*<ol>/s)
  expect(slide(5).html).toMatch(/<strong>Evaporação.*<em>externa.*<mark>Anote.*<mark><strong>Importante:/s)
  for (const cor of ['destaque','azul','verde','rosa','violeta'])
    expect(slide(6).html).toContain('class="'+cor+'"')
  expect(slide(7).html).toMatch(/<blockquote>.*<a href="https:\/\/example.org\/material"/s)
  expect(slide(8).html).toContain('<code>**palavra**</code>')
  expect(slide(8).html).toContain('\n---\n==Estes sinais ficam visíveis==')
  expect(slide(9).html.match(/<li>/g)).toHaveLength(3)
})

it('confere diretivas, imagens, créditos e formatos de vídeo', () => {
  expect(slide(10)).toMatchObject({fundo:'#0f3d2e',cor:'#fff',alinhamento:'center',transicao:'zoom'})
  expect(slide(10,1).fundo).toBeUndefined()
  expect(slide(11)).toMatchObject({gradiente:['#102040','#207060'],escurecimento:25,alinhamento:'right',transicao:'none'})
  expect(slide(12)).toMatchObject({imagem:'https://midia.example/SUA-FOTO.jpg',escurecimento:50,creditos:['Acervo da escola']})
  expect(slide(13).html).toContain('<img')
  expect(slide(13,1).creditos).toEqual(['KLIPY · AUTOR'])
  expect(slide(14).imagens?.[0]).toMatchObject({escala:150,alinhamento:'centro'})
  expect(slide(14,1).imagens?.[0]).toMatchObject({escala:100,alinhamento:'direita'})
  exemplos[14].slides.forEach((s,i) => expect(s.html).toContain(i<4
    ? 'https://www.youtube-nocookie.com/embed/ID_VIDEO_01' : 'https://player.vimeo.com/video/123456789'))
})

it('confere o exercício, os erros intencionais e a aula completa', () => {
  expect(slide(16,1).html).toContain('<strong>Sólido.</strong>')
  expect(slide(17)).toMatchObject({fundo:undefined,transicao:undefined,alinhamento:'left'})
  for (const literal of ['#Sem espaço','==Faltou fechar','[Palavra]{cor=laranja}','@video('])
    expect(slide(17).html).toContain(literal)
  expect(slide(18,3)).toMatchObject({fundo:'#14364a',cor:'#fff'})
  expect(slide(18,4).fundo).toBeUndefined()
  expect(slide(18,4).html).toContain('class="azul"')
  expect(slide(18,5).transicao).toBe('none')
})

it('valida também os trechos da folha de consulta rápida', () => {
  const tabela = texto.split('## 10. Consulta rápida')[1].split('<a id=')[0]
  const trechos = [...tabela.matchAll(/(`{1,2})(.*?)\1/g)].map(m => m[2].trim())
  expect(trechos).toHaveLength(17)
  expect(parseMarkdown('A\n'+trechos[0]+'\nB').slides).toHaveLength(2)
  const aula = parseMarkdown(trechos.slice(1).join('\n---\n'))
  expect(aula.slides.map(s => s.html).join('')).toMatch(/<h1>.*<h2>.*<ul>.*<ol>.*<strong>.*<em>.*<mark>.*class="destaque".*<a href=.*<blockquote>.*<code>texto.*<img.*<iframe/s)
  expect(aula.slides[11].alinhamento).toBe('center')
  expect(aula.slides[12].fundo).toBe('#0f3d2e')
  expect(aula.slides[14].imagens?.[0]).toMatchObject({escala:100,alinhamento:'direita'})
})
