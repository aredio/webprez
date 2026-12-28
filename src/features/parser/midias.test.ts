import { expect, it, vi } from 'vitest'

it('publica só imagens e fundos privados exibidos, sem duplicatas', async () => {
  vi.stubEnv('VITE_SUPABASE_URL','https://projeto.test')
  const { midiasPublicadas } = await import('./index')
  const base = 'https://projeto.test/storage/v1/object/authenticated/aulas/'
  const [a,b,c] = ['a','b','c'].map(x => '1'.repeat(36)+'/'+x.repeat(36)+'.png')
  const escondida = '![]('+base+c+')'
  const texto = ['![]('+base+a+')','![]('+base+a+')','<!-- '+escondida+' -->','',
    '~~~',escondida,'~~~',escondida.replace('projeto','outro'),'---','<!-- slide: fundo=imagem('+base+b+') -->'].join('\n')
  expect(midiasPublicadas(texto)).toEqual([a,b])
  vi.unstubAllEnvs()
})
