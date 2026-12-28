import { expect,it } from 'vitest'
import { renderSlide } from '.'
import { alterarImagem } from './imagens'

const foto = '![foto](https://teste.org/a.gif "KLIPY")'
it('mantém a renderização antiga sem atributos',()=>{
  expect(renderSlide(foto).html).toBe('<p><img src="https://teste.org/a.gif" alt="foto" title="KLIPY"></p>')
})
it.each([['-5',10],['250',200],['150',150],['abc',undefined],['1.5',undefined]])('valida %s', (valor,escala)=>{
  const slide = renderSlide(foto+'{escala='+valor+' alinhamento=invalido onclick=alert}')
  expect(slide.imagens![0].escala).toBe(escala)
  expect(slide.imagens![0].alinhamento).toBeUndefined()
  expect(slide.html).toBe(renderSlide(foto).html)
})
it('altera apenas a segunda ocorrência, preservando diretiva, código, crédito e texto',()=>{
  const original = '<!-- slide: fundo=#fff -->\n'+foto+' e `'+foto+'` '+foto+' fim'
  function editar(doc:string, ajustar=false) {
    const img = renderSlide(doc).imagens![1]
    const c = alterarImagem(0,img,ajustar ? {} : {escala:150,alinhamento:'centro'})
    return doc.slice(0,c.from)+c.insert+doc.slice(c.to)
  }
  const novo = editar(original)
  expect(novo).toBe(original.replace(' fim','{escala=150 alinhamento=centro} fim'))
  expect(renderSlide(novo).imagens![1]).toMatchObject({escala:150,alinhamento:'centro'})
  expect(editar(novo,true)).toBe(original)
})
