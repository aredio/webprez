import { db } from '../../lib/supabase'
import { urlPrivada } from '../../lib/arquivosPrivados'

export function dimensoes(largura: number, altura: number) {
  const escala = Math.min(1, 1920 / Math.max(largura, altura))
  return [largura, altura].map(n => Math.max(1, Math.round(n * escala)))
}

export async function upload(arquivo: File) {
  if (!['image/png','image/jpeg','image/webp'].includes(arquivo.type) || arquivo.size > 20 * 1024 ** 2) throw Error()
  const img = await createImageBitmap(arquivo)
  const canvas = document.createElement('canvas')
  const [w,h] = dimensoes(img.width,img.height)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error()
  ctx.drawImage(img,0,0,w,h)
  img.close()
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve,'image/webp',.88))
  if (!blob || blob.size > 10 * 1024 ** 2) throw Error()
  const { data: { user } } = await db().auth.getUser()
  if (!user) throw Error()
  const caminho = user.id + '/' + crypto.randomUUID() + (blob.type === 'image/webp' ? '.webp' : '.png')
  const { error } = await db().storage.from('aulas').upload(caminho, blob, { contentType:blob.type })
  if (error) throw error
  return { url:urlPrivada(caminho), titulo:arquivo.name.replace(/\.[^.]+$/,'') }
}
