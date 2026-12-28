export type Copia = { titulo: string; markdown: string }

// Não inicializa o cliente de Auth, mesmo se o professor abrir o link na própria aba.
export async function lerPublicacao(token: string, signal: AbortSignal): Promise<Copia | null> {
  if (!/^[a-f0-9]{64}$/.test(token)) return null
  const url = import.meta.env.VITE_SUPABASE_URL
  const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !apikey?.startsWith('sb_publishable_')) throw Error()
  const r = await fetch(url + '/rest/v1/rpc/ler_publicacao', {
    method:'POST', headers:{ apikey, 'Content-Type':'application/json' },
    credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', signal,
    body:JSON.stringify({ p_token:token }),
  })
  if (!r.ok) throw Error()
  const dados = await r.json()
  if (dados === null) return null
  if (typeof dados.markdown !== 'string' || typeof dados.titulo !== 'string') throw Error()
  return dados
}
