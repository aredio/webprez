import { expect, it } from 'vitest'
import { configurarSlide } from '../editor/personalizar'
import { parseMarkdown } from '../parser'
import { ajustarFonte } from './fonte'

it.each([['80%',80],['-1%',50],['201%',200],['80',undefined],['80.5%',undefined],['abc%',undefined]] as const)(
  'interpreta fonte-tamanho=%s', (valor, esperado) => {
    const [slide] = parseMarkdown('<!-- slide: fonte-tamanho='+valor+' fundo=#123 -->\nOlá').slides
    expect(slide.fonteTamanho).toBe(esperado)
    expect(slide.fundo).toBe('#123')
  })

it('volta ao automático sem mudar o resto da aula', () => {
  const original = 'A\n---\n<!-- slide: alinhamento=centro -->\n# B'
  function mudar(md:string, valor:string) {
    const {from,to,insert} = configurarSlide(md,md.length,'fonte-tamanho',valor)!
    return md.slice(0,from)+insert+md.slice(to)
  }
  const manual = mudar(original,'120%')
  expect(parseMarkdown(manual).slides.map(s=>s.fonteTamanho)).toEqual([undefined,120])
  expect(mudar(manual,'')).toBe(original)
})

it.each([
  ['texto curto',1,undefined,100,false],
  ['lista longa',12,undefined,74,false],
  ['mínimo insuficiente',30,undefined,60,true],
  ['manual com excesso',12,90,90,true],
  ['manual ampliado',1,200,200,false],
] as const)('%s', (_,linhas,manual,percentual,excesso)=>{
  let leituras = 0
  expect(ajustarFonte(manual, n=>{
    leituras++
    return linhas*(n*.5+12)<=592
  })).toEqual({percentual,excesso})
  expect(leituras).toBeLessThanOrEqual(manual || linhas===1 ? 1 : 8)
})
