import { afterEach, expect, it, vi } from 'vitest'
import api from '../../../api/pixabay'

const url = 'https://app.test/api/pixabay?q=lua&page=1'
const headers = { Authorization:'Bearer sessao' }
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it('recusa chamadas sem sessão antes de contatar o provedor',async () => {
  const rede = vi.fn()
  vi.stubGlobal('fetch',rede)
  expect((await api.fetch(new Request(url))).status).toBe(401)
  expect(rede).not.toHaveBeenCalled()
})

it('valida o professor, filtra, reutiliza a busca por 24 h e importa pelo ID',async () => {
  vi.stubEnv('VITE_SUPABASE_URL','https://projeto.test')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY','sb_publishable_teste')
  vi.stubEnv('PIXABAY_API_KEY','privada-teste')
  let cache: { expira_em:string; resultado: unknown } | undefined
  let buscas = 0
  let uploads = 0
  let dono = false
  const foto = 'https://cdn.pixabay.com/teste.jpg'
  vi.stubGlobal('fetch',async (entrada: string, init: RequestInit) => {
    const req = new URL(entrada)
    if (req.pathname === '/auth/v1/user') return Response.json({id:'professor'})
    if (req.pathname.endsWith('/eh_professor')) return Response.json(dono)
    if (req.pathname.endsWith('/pixabay_cache')) {
      if (init.method === 'POST') cache = JSON.parse(String(init.body))
      return Response.json(cache ? [cache] : [])
    }
    if (req.pathname === '/api/') {
      buscas++
      expect(req.searchParams.get('safesearch')).toBe('true')
      expect(req.searchParams.get('key')).toBe('privada-teste')
      return Response.json({ totalHits:1, hits:[{id:5, user:'Ana',tags:'lua',
        largeImageURL:foto, webformatURL:foto, pageURL:'https://pixabay.com/lua/'}] })
    }
    if (req.href === foto) return new Response('foto',{headers:{'content-type':'image/jpeg'}})
    if (req.pathname.startsWith('/storage/v1/object/aulas/professor/')) {
      uploads++
      return Response.json({Key:'foto'})
    }
    throw Error()
  })
  const busca = () => api.fetch(new Request(url,{headers}))
  expect((await busca()).status).toBe(403)
  dono = true
  const primeira = await busca()
  expect(primeira.status).toBe(200)
  expect(await primeira.text()).not.toContain('privada-teste')
  expect((await busca()).status).toBe(200)
  expect(Date.parse(cache!.expira_em)-Date.now()).toBeCloseTo(86400000,-3)
  const importar = (id: number) => api.fetch(new Request(url+'&id='+id,{method:'POST',headers}))
  expect((await importar(6)).status).toBe(404)
  expect((await importar(5)).status).toBe(200)
  expect(buscas).toBe(1)
  expect(uploads).toBe(1)
})
