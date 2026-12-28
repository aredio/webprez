import { expect, it, vi } from 'vitest'

it('publica só imagens e fundos privados exibidos, sem duplicatas', async () => {
  vi.stubEnv('VITE_SUPABASE_URL','https://projeto.test')
  const { midiasPublicadas, renderSlide } = await import('./index')
  const base = 'https://projeto.test/storage/v1/object/authenticated/aulas/'
  const [a,b,c] = ['a','b','c'].map(x => '1'.repeat(36)+'/'+x.repeat(36)+'.png')
  const escondida = '![]('+base+c+')'
  const texto = ['![]('+base+a+')','![]('+base+a+')','<!-- '+escondida+' -->','',
    '~~~',escondida,'~~~',escondida.replace('projeto','outro'),'---','<!-- slide: fundo=imagem('+base+b+') -->'].join('\n')
  expect(midiasPublicadas(texto)).toEqual([a,b])
  expect(midiasPublicadas('![]('+base+a+'){escala=150 alinhamento=direita}')).toEqual([a])
  const privado = renderSlide('![]('+base+a+'){escala=200 alinhamento=centro}')
  expect(privado.html).toContain('data-arquivo="'+a+'"')
  expect(privado.html).not.toContain('src=')
  expect(privado.imagens?.[0].escala).toBe(200)
  vi.unstubAllEnvs()
})
