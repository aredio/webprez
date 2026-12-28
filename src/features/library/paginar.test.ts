import { expect, it } from 'vitest'
import { paginar } from './paginar'

it('segue até o fim mesmo quando o servidor limita a página', async () => {
  const lista = Array.from({length:1003},(_,i) => i)
  expect(await paginar(async (de,ate) => ({
    data:lista.slice(de, Math.min(de+70,ate+1)),error:null,count:lista.length,
  }))).toEqual(lista)
})
