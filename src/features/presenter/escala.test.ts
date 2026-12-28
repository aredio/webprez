import { expect,it } from 'vitest'
import { dimensionar,tamanho } from './escala'

it.each([
  [200,120,100,200,120],
  [2000,900,100,2000,900],
  [300,1400,50,150,700],
  [320,180,150,480,270],
  [300,1200,undefined,142.5,570],
])('preserva a proporção de %i × %i na escala %s', (w,h,n,largura,altura)=>{
  expect(tamanho(w,h,n)).toEqual({largura,altura})
})

it.each([['esquerda',0],['centro',-360],['direita',-720]] as const)(
  'ancora o corte à %s',(alinhamento,x)=>{
    const img = {naturalWidth:2000,naturalHeight:900,style:{},dataset:{},closest:()=>null} as unknown as HTMLImageElement
    dimensionar(img,{alinhamento,escala:100})
    expect(img.style.width).toBe('2000px')
    expect(img.style.marginLeft).toBe('calc('+x+'px - var(--respiro-slide))')
  })
