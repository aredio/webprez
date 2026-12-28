const base = import.meta.env.VITE_SUPABASE_URL + '/storage/v1/object/authenticated/aulas/'

export function urlPrivada(caminho: string) {
  if (!/^[\da-f-]{36}\/[\da-f-]{36}\.(jpg|png|webp)$/i.test(caminho)) throw Error('Arquivo inválido.')
  return base + caminho
}

export function caminhoPrivado(url?: string) {
  if (!url?.startsWith(base)) return
  const caminho = url.slice(base.length)
  try { if (urlPrivada(caminho) === url) return caminho }
  catch { return }
}

export async function baixar(caminho: string) {
  const { db } = await import('./supabase')
  const { data, error } = await db().storage.from('aulas').download(caminho)
  if (error) throw error
  return URL.createObjectURL(data)
}
