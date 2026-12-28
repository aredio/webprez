import { expect, it, vi } from 'vitest'
import { parseMarkdown } from '../parser'
import { inserirMidia, trocarFundo } from '../editor/inserir'
import { lerGifs } from './provedores'
import { dimensoes } from './upload'
import { ativarVideos } from '../presenter/midia'

const url = 'https://static1.klipy.com/a.gif?x=1&y=2'
const gif = { type:'gif', slug:'a', title:'Terra', file:{hd:{gif:{url}}}, username:'Autor' }
const midia = { titulo:'[Terra]', url, credito:'KLIPY · Autor' }

it('preserva ordem, URL original e autoria do KLIPY', () => {
  const dados = lerGifs({data:[gif,{...gif,slug:'b'}],has_next:true},'teste-privado')
  expect(dados.itens.map(i=>i.id)).toEqual(['a','b'])
  expect(dados.itens[0]).toMatchObject({original:url, credito:midia.credito})
  expect(dados.mais).toBe(true)
  expect(() => lerGifs({data:[gif],has_next:false},'a.gif')).toThrow()
})

it.each([true,false])('insere na segunda página e mantém o crédito (fundo %s)', fundo => {
  const texto = '---\ntema: Quadro\n---\n# Primeiro\n---\n<!-- slide: cor=#123 -->\n# Segundo\n---\n# Último'
  const {changes} = inserirMidia(texto, texto.indexOf('Segundo'), midia, fundo)
  const md = texto.slice(0,changes.from) + changes.insert + texto.slice('to' in changes ? changes.to : changes.from)
  const {slides} = parseMarkdown(md)
  expect(md).toContain(url)
  expect(slides).toHaveLength(3)
  expect(slides[0].html).toBe('<h1>Primeiro</h1>')
  expect(slides[2].html).toBe('<h1>Último</h1>')
  expect(slides[1]).toMatchObject({cor:'#123',creditos:[midia.credito]})
  if (fundo) expect(slides[1].imagem).toBe(url)
  else expect(slides[1].html).toContain('<img')
})

it('limita imagens próprias preservando proporção sem ampliar', () => {
  expect(dimensoes(3840,2160)).toEqual([1920,1080])
  expect(dimensoes(600,900)).toEqual([600,900])
})

it('não requisita iframes no HTML inicial e pausa na saída', () => {
  const [slide] = parseMarkdown('@video(https://youtu.be/abcdefghijk) @video(https://vimeo.com/123)').slides
  expect(slide.html).not.toMatch(/\ssrc=/)
  expect(slide.html).toContain('data-player-src')
  const videos = ['https://www.youtube-nocookie.com/embed/abcdefghijk','https://player.vimeo.com/video/123']
    .map(playerSrc => ({ dataset:{playerSrc}, contentWindow:{postMessage:vi.fn()}, src:'',
      hasAttribute() { return !!this.src } }))
  vi.stubGlobal('location',{origin:'https://webprez.test'})
  const pausar = ativarVideos({querySelectorAll:()=>videos} as unknown as HTMLElement)
  expect(videos[0].src).toContain('enablejsapi=1')
  pausar()
  expect(videos[0].contentWindow.postMessage).toHaveBeenCalledWith(expect.stringContaining('pauseVideo'),'https://www.youtube-nocookie.com')
  expect(videos[1].contentWindow.postMessage).toHaveBeenCalledWith(expect.stringContaining('pause'),'https://player.vimeo.com')
  vi.unstubAllGlobals()
})

it('não insere a chave em título ou URL quando a resposta é inválida', () => {
  const exposta = {...gif,title:'segredo-teste'}
  expect(() => lerGifs({data:[exposta],has_next:false},'segredo-teste')).toThrow()
})

it('não mostra uma grade parcial se o KLIPY retornar publicidade', () => {
  expect(() => lerGifs({data:[gif,{...gif,type:'ad'}],has_next:false},'teste-privado')).toThrow()
})

it('limpa o crédito ao substituir o fundo e preserva as demais diretivas', () => {
  const md = '<!-- slide: alinhamento=centro fundo=imagem(/foto.png) credito=Pixabay -->\nAula'
  const troca = trocarFundo(md,0,'#fff')!
  expect(md.slice(0,troca.from)+troca.insert+md.slice(troca.to)).toBe('<!-- slide: alinhamento=centro fundo=#fff -->\nAula')
})
