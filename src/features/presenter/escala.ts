import type { Ajuste } from '../parser/imagens'

export function tamanho(w:number,h:number,escala?:number) {
  const fator = escala === undefined ? Math.min(1,1152/w,570/h) : escala/100
  return { largura:w*fator, altura:h*fator }
}

export function dimensionar(img:HTMLImageElement, ajuste:Ajuste) {
  const {escala,alinhamento} = ajuste
  if (!img.naturalWidth) return
  if (escala === undefined && !alinhamento) {
    img.removeAttribute('data-dimensionada')
    img.removeAttribute('style')
    return
  }
  const {largura,altura} = tamanho(img.naturalWidth,img.naturalHeight,escala)
  const proporcao = alinhamento === 'esquerda' ? 0 : alinhamento === 'direita' ? 1 : .5
  const conteudo = img.closest('[data-conteudo]')
  const soImagem = conteudo && !conteudo.textContent?.trim() && conteudo.querySelectorAll('img,iframe').length === 1
  img.dataset.dimensionada = ''
  img.style.width = largura+'px'
  img.style.marginLeft = 'calc('+((1280-largura)*proporcao)+'px - var(--respiro-slide))'
  img.style.marginTop = soImagem ? 'calc('+((720-altura)/2)+'px - var(--respiro-slide))' : '0'
}
