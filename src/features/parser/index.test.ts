import { expect, it } from 'vitest'
import { parseMarkdown } from '.'

const slides = (md: string) => parseMarkdown(md).slides

it.each(['~~~', '````'])('preserva separadores em código com %s', cerca => {
  const lista = slides(cerca + 'md\n---\n==literal==\n' + cerca + '\n---\nFim')
  expect(lista).toHaveLength(2)
  expect(lista[0].html).toContain('---\n==literal==')
})

it('ignora diretivas inválidas sem perder o conteúdo', () => {
  expect(slides('<!-- slide: fundo=url(x) alinhamento=constructor transicao=voar ??? -->\n# Aula')[0])
    .toEqual({ fundo: undefined, alinhamento: 'left', transicao: undefined, html: '<h1>Aula</h1>' })
})

it('mantém slides vazios e não exige frontmatter', () => {
  const aula = parseMarkdown('---\n# Aula\n---\n---\nFim\n---')
  expect(aula.metadados).toEqual({ tema: 'Claro', fonte: 'Montserrat', transicao: 'none' })
  expect(aula.slides.map(s => s.html)).toEqual(['', '<h1>Aula</h1>', '', '<p>Fim</p>', ''])
})

it('lê metadados, diretivas e estilos', () => {
  const aula = parseMarkdown(`---
tema: quadro
fonte: Caladea
transicao: slide
---
<!-- slide: fundo=#0f3d2e transicao=fade alinhamento=centro -->
**a** *b* ==c== [d]{cor=destaque}`)
  expect(aula.metadados).toEqual({ tema: 'Quadro', fonte: 'Caladea', transicao: 'slide' })
  expect(aula.slides[0]).toMatchObject({ fundo: '#0f3d2e', transicao: 'fade', alinhamento: 'center' })
  expect(aula.slides[0].html).toBe('<p><strong>a</strong> <em>b</em> <mark>c</mark> <span class="destaque">d</span></p>')
})

it('descarta HTML malicioso e protocolos perigosos', () => {
  const [s] = slides('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[x](javascript:alert) ![x](data:text/html,x)\n\n<iframe src="https://evil.test"></iframe>')
  expect(s.html).not.toMatch(/script|onerror|data:|iframe|evil/)
})

it('aceita imagens, GIF e somente embeds autorizados', () => {
  const [s] = slides('![Sol](sol.gif) @video(https://youtu.be/abcdefghijk) @video(https://vimeo.com/234) @video(https://vimeo.com.evil.test/123)')
  expect(s.html).toContain('src="sol.gif"')
  expect(s.html).toContain('src="https://www.youtube-nocookie.com/embed/abcdefghijk"')
  expect(s.html).toContain('src="https://player.vimeo.com/video/234"')
  expect(s.html.match(/<iframe/g)).toHaveLength(2)
})

it('preserva o conteúdo após uma diretiva sem fechamento', () => {
  expect(slides('<!-- slide: fundo=\n# Aula')[0].html).toBe('<h1>Aula</h1>')
})

it('mantém a ordem em uma aula de 30 slides', () => {
  const lista = slides(Array.from({ length: 30 }, (_, i) => '# Aula ' + i).join('\n---\n'))
  expect(lista).toHaveLength(30)
  lista.forEach((s, i) => expect(s.html).toBe('<h1>Aula ' + i + '</h1>'))
})

it.each([
  ['==**a**==','<mark><strong>a</strong></mark>'],
  ['==*a*==','<mark><em>a</em></mark>'],
  ['==texto **a** fim==','<mark>texto <strong>a</strong> fim</mark>'],
  ['**==a==**','<strong><mark>a</mark></strong>'],
  ['==sem fechamento','==sem fechamento'],
  ['`==código==`','<code>==código==</code>'],
])('marca-texto com ênfase ou delimitadores literais em %s', (md,html) => {
  expect(slides(md)[0].html).toBe('<p>'+html+'</p>')
})
