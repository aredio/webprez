import { baixar, caminhoPrivado } from '../../lib/arquivosPrivados'

export function ativarVideos(conteudo: HTMLElement) {
  const players = conteudo.querySelectorAll<HTMLIFrameElement>('iframe[data-player-src]')
  players.forEach(player => {
    if (player.hasAttribute('src')) return
    const url = new URL(player.dataset.playerSrc!)
    if (url.hostname === 'www.youtube-nocookie.com') {
      url.searchParams.set('enablejsapi','1')
      url.searchParams.set('origin',location.origin)
    } else if (url.hostname === 'player.vimeo.com') url.searchParams.set('api','1')
    else return
    player.src = url.href
  })
  return () => players.forEach(player => {
    if (!player.hasAttribute('src')) return
    const origem = new URL(player.src).origin
    const comando = origem === 'https://player.vimeo.com'
      ? {method:'pause'} : {event:'command',func:'pauseVideo',args:[]}
    player.contentWindow?.postMessage(JSON.stringify(comando), origem)
  })
}

export function carregarImagens(conteudo: HTMLElement, fundo: string | undefined,
  aplicarFundo: (url: string) => void, erro: () => void, token?: string) {
  let ativo = true
  const blobs: string[] = []
  const falha = () => { if (ativo) erro() }
  function carregar(img: HTMLImageElement, caminho?: string) {
    img.onerror = falha
    if (caminho) {
      if (token) {
        img.src = '/api/midia-publicada?' + new URLSearchParams({token,arquivo:caminho})
        return
      }
      baixar(caminho).then(url => {
        if (!ativo) return URL.revokeObjectURL(url)
        blobs.push(url)
        img.src = url
      }).catch(falha)
    } else if (img.src && img.complete && !img.naturalWidth) falha()
  }
  conteudo.querySelectorAll('img').forEach(img => carregar(img,img.dataset.arquivo))
  if (fundo) {
    const img = new Image()
    img.onload = () => { if (ativo) aplicarFundo(img.src) }
    const caminho = caminhoPrivado(fundo)
    carregar(img,caminho)
    if (!caminho) img.src = fundo
  }
  return () => {
    ativo = false
    blobs.forEach(url => URL.revokeObjectURL(url))
  }
}
