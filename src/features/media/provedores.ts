import { db } from '../../lib/supabase'
import { urlPrivada } from '../../lib/arquivosPrivados'

export type Midia = { url: string; titulo: string; credito?: string }
type Item = { id: string; titulo: string; previa: string; credito: string; fonte?: string; original?: string }
type Consulta = { q: string; pagina: number }
type Pagina = { itens: Item[]; mais: boolean }
export interface Provedor {
  nome: string
  dica: string
  site: string
  buscar: (consulta: Consulta, sinal: AbortSignal) => Promise<Pagina>
  inserir: (item: Item, consulta: Consulta, sinal: AbortSignal) => Promise<Midia>
}

async function pixabay({ q, pagina }: Consulta, signal: AbortSignal, id?: string) {
  const { data: { session } } = await db().auth.getSession()
  if (!session) throw Error('Entre novamente para buscar imagens.')
  const params = new URLSearchParams({ q, page:String(pagina) })
  if (id) params.set('id', id)
  const r = await fetch('/api/pixabay?' + params, {
    method:id ? 'POST' : 'GET', signal, headers:{ Authorization:'Bearer ' + session.access_token },
  })
  if (!r.ok) throw Error()
  return r.json()
}

type Gif = {
  type: string; slug: string; title: string
  file: Record<string, { gif?: { url: string } }>
  username?: string; source?: string; attribution?: string
}

function original(url: string | undefined, chave: string) {
  if (!url || !/^https:\/\/static[12]?\.klipy\.com\//.test(url) || /[\s<>"'\\]/.test(url)
    || url.includes(chave) || decodeURIComponent(url).includes(chave)) throw Error()
  return url
}

export function lerGifs(dados: { data: Gif[]; has_next: boolean }, chave: string): Pagina {
  return {
    mais: dados.has_next,
    itens: dados.data.map(g => {
      if (g.type === 'ad') throw Error('Anúncios ativos')
      const url = original(g.file.hd?.gif?.url ?? g.file.md?.gif?.url ?? g.file.sm?.gif?.url, chave)
      const credito = ['KLIPY', g.username, g.source, g.attribution].filter(v => typeof v === 'string' && v).join(' · ')
      if (credito.includes(chave) || g.title?.includes(chave)) throw Error()
      return { id:g.slug, titulo:g.title || 'GIF', credito, original:url,
        previa:original(g.file.sm?.gif?.url ?? g.file.xs?.gif?.url ?? url, chave) }
    }),
  }
}

export const provedores: Record<'Imagens' | 'GIFs', Provedor> = {
  Imagens: {
    nome:'Pixabay', dica:'Buscar imagens', site:'https://pixabay.com/',
    buscar: async (consulta, sinal) => {
      const pagina = await pixabay(consulta, sinal)
      if (!Array.isArray(pagina?.itens)) throw Error()
      return pagina
    },
    inserir: async (item, consulta, sinal) => {
      const { caminho } = await pixabay(consulta, sinal, item.id)
      return { url:urlPrivada(caminho), titulo:item.titulo, credito:item.credito }
    },
  },
  GIFs: {
    nome:'KLIPY', dica:'Search KLIPY', site:'https://klipy.com/',
    buscar: async ({q, pagina}, signal) => {
      const { data, error } = await db().from('klipy_keys').select('app_key').abortSignal(signal).single()
      if (error || !data?.app_key) throw Error()
      const chave: string = data.app_key
      const params = new URLSearchParams({ q, page:String(pagina), per_page:'12', locale:'pt_BR',
        content_filter:'high', format_filter:'gif' })
      const r = await fetch('https://api.klipy.com/api/v1/' + encodeURIComponent(chave) + '/gifs/search?' + params,
        { signal, cache:'no-store', redirect:'error', referrerPolicy:'no-referrer' })
      if (!r.ok) throw Error()
      const json = await r.json()
      if (!json.result) throw Error()
      return lerGifs(json.data, chave)
    },
    inserir: async item => ({ url:item.original!, titulo:item.titulo, credito:item.credito }),
  },
}
