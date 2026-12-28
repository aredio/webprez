import { expect, it } from 'vitest'
import { renderSlide } from '../parser'
import { fundoEscuro } from './Folha'
import { readFileSync } from 'node:fs'
const css = readFileSync('src/features/presenter/demo.module.css','utf8')

it('aplica branco ou preto AA nos links e destaques conforme o fundo efetivo', () => {
  for (const [fundo,escuro] of [['#000',true],['#fff',false],['#757575',true],['#767676',false]] as const) {
    expect(fundoEscuro(renderSlide('<!-- slide: fundo='+fundo+' -->'))).toBe(escuro)
    const regra = css.split('.folha[data-escuro='+escuro+']')[1].split('}')[0]
    expect(regra).toContain('--destaque:var(--'+(escuro?'papel':'preto')+')')
  }
  expect(css).toMatch(/\.conteudo a,\.conteudo :global\(\.destaque\).*color:var\(--destaque\)/)
})

it('considera escurecimento e protege destaques sobre fundos variáveis', () => {
  expect(fundoEscuro(renderSlide('<!-- slide: fundo=#fff escurecimento=80 -->'))).toBe(true)
  expect(css).toContain('.folha[data-variavel=true] {--destaque:var(--papel);--base-destaque:var(--preto)}')
})
