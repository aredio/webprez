import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { Guia } from './Guia'

it.each(['Claro', 'Escuro', 'Quadro'])('oferece a ampliação do tema %s', tema => {
  const html = renderToStaticMarkup(<Guia />)
  expect(html).toContain(`aria-label="Ampliar tema ${tema}"`)
  expect(html).toContain(`data-tema="${tema}"`)
})

it('liga a navegação às seções do guia', () => {
  const html = renderToStaticMarkup(<Guia />)
  for (const id of ['temas', 'tipografia', 'tokens', 'componentes']) {
    expect(html).toContain(`href="#${id}"`)
    expect(html).toContain(`<section id="${id}"`)
  }
})
