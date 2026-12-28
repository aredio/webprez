import { env } from 'node:process'
import { createClient } from '@supabase/supabase-js'

const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' }
const falha = (status: number) => new Response(null, { status, headers })

export default {
  async fetch(req: Request) {
    if (req.method !== 'GET') return falha(405)
    const params = new URL(req.url).searchParams
    const token = params.get('token')
    const arquivo = params.get('arquivo')
    if (!token || !/^[a-f0-9]{64}$/.test(token) || !arquivo ||
      !/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(arquivo)) return falha(404)
    const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: publica, SUPABASE_SECRET_KEY: segredo } = env
    if (!url || !publica || !segredo) return falha(503)
    try {
      const auth = { persistSession:false, autoRefreshToken:false, detectSessionInUrl:false }
      const {data, error} = await createClient(url, publica, { auth })
        .rpc('ler_publicacao', {p_token:token, p_arquivo:arquivo})
      if (error || data?.arquivo !== arquivo) return falha(404)
      // A chave de servidor só é usada para o objeto autorizado pela cópia.
      const foto = await createClient(url, segredo, { auth }).storage.from('aulas').download(arquivo)
      if (foto.error || !['image/png','image/webp','image/jpeg'].includes(foto.data.type)) return falha(404)
      return new Response(foto.data, { headers })
    } catch { return falha(502) }
  },
}
