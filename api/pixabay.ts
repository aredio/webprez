import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { env } from 'node:process'

type Foto = { id: number; largeImageURL: string; webformatURL: string; tags: string; user: string; pageURL: string }
type Resultado = { hits: Foto[]; totalHits: number }

function resposta(dados: unknown, status = 200) {
  return Response.json(dados, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

function origem(url: string) {
  const u = new URL(url)
  if (u.protocol !== 'https:' || !['pixabay.com','cdn.pixabay.com'].includes(u.host)
    || u.username || u.password || u.searchParams.has('key')) throw Error()
  return url
}

async function buscar(consulta: string, pagina: number, key: string) {
  const url = new URL('https://pixabay.com/api/')
  url.search = new URLSearchParams({ key, q: consulta, page: String(pagina), per_page:'12',
    lang:'pt', safesearch:'true' }).toString()
  const r = await fetch(url, { redirect:'error', signal:AbortSignal.timeout(9000) })
  if (!r.ok) throw Error()
  const json: Resultado = await r.json()
  return { totalHits: json.totalHits, hits: json.hits.map(f => ({
    id: f.id, tags: f.tags, user: f.user, pageURL: origem(f.pageURL),
    webformatURL: origem(f.webformatURL), largeImageURL: origem(f.largeImageURL),
  })) }
}

async function atender(req: Request) {
  const bearer = req.headers.get('authorization')
  if (!bearer?.startsWith('Bearer ')) return resposta(null, 401)
  const projeto = env.VITE_SUPABASE_URL
  const chave = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!projeto || !chave || !env.PIXABAY_API_KEY) return resposta(null, 503)
  const db = createClient(projeto, chave, {
    global: { headers: { Authorization: bearer } },
    auth: { persistSession:false, autoRefreshToken:false, detectSessionInUrl:false },
  })
  const { data: { user } } = await db.auth.getUser(bearer.slice(7))
  if (!user) return resposta(null, 401)
  const acesso = await db.rpc('eh_professor')
  if (acesso.error || acesso.data !== true) return resposta(null, 403)

  const params = new URL(req.url).searchParams
  const consulta = params.get('q')?.trim() ?? ''
  const pagina = Number(params.get('page'))
  if (!consulta || consulta.length > 100 || !Number.isSafeInteger(pagina) || pagina < 1 || pagina > 42)
    return resposta(null, 400)

  const agora = Date.now()
  const cache = await db.from('pixabay_cache').select('resultado')
    .eq('consulta', consulta).eq('pagina', pagina).gt('expira_em', new Date(agora).toISOString())
    .maybeSingle().throwOnError()
  let resultado: Resultado | undefined = cache.data?.resultado
  if (!resultado) {
    if (req.method === 'POST') return resposta(null, 410)
    resultado = await buscar(consulta, pagina, env.PIXABAY_API_KEY)
    await db.from('pixabay_cache').delete().lte('expira_em', new Date(agora).toISOString()).throwOnError()
    await db.from('pixabay_cache').upsert({
      owner_id: user.id, consulta, pagina, resultado, expira_em:new Date(agora + 86400000).toISOString(),
    }).throwOnError()
  }
  if (req.method === 'GET') return resposta({
    itens: resultado.hits.map(f => ({ id:String(f.id), titulo:f.tags, previa:f.webformatURL,
      credito:'Pixabay · ' + f.user, fonte:f.pageURL })),
    mais: pagina * 12 < Math.min(500, resultado.totalHits),
  })

  // A seleção só aceita o ID da página consultada, nunca uma URL enviada pelo navegador.
  const foto = resultado.hits.find(f => String(f.id) === params.get('id'))
  if (!foto) return resposta(null, 404)
  const r = await fetch(origem(foto.largeImageURL), { redirect:'error', signal:AbortSignal.timeout(12000) })
  const tipo = r.headers.get('content-type')?.split(';')[0]
  const ext = tipo === 'image/jpeg' ? 'jpg' : tipo === 'image/png' ? 'png' : tipo === 'image/webp' ? 'webp' : ''
  if (!r.ok || !ext || Number(r.headers.get('content-length')) > 10485760) return resposta(null, 422)
  const arquivo = await r.arrayBuffer()
  if (arquivo.byteLength > 10485760) return resposta(null, 413)
  const caminho = user.id + '/' + randomUUID() + '.' + ext
  const { error } = await db.storage.from('aulas').upload(caminho, arquivo, { contentType: tipo })
  if (error) throw error
  return resposta({ caminho })
}

export default {
  async fetch(req: Request) {
    if (!['GET','POST'].includes(req.method)) return resposta(null,405)
    try { return await atender(req) }
    catch { return resposta(null, 502) }
  },
}
