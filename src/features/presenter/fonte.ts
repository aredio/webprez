import { tamanho } from './escala'
import type { Aula } from '../parser'

export type ResultadoFonte = { percentual:number; excesso:boolean }

export function ajustarFonte(manual:number | undefined, cabe:(valor:number)=>boolean):ResultadoFonte {
  const inicial = manual ?? 100
  const excesso = !cabe(inicial)
  if (manual !== undefined || !excesso) return {percentual:inicial,excesso}
  let minimo = 60, maximo = 99
  if (!cabe(minimo)) return {percentual:minimo,excesso:true}
  while (minimo < maximo) {
    const meio = Math.ceil((minimo+maximo)/2)
    if (cabe(meio)) minimo = meio
    else maximo = meio-1
  }
  return {percentual:minimo,excesso:false}
}

// A cópia não herda transformações do Reveal nem o tamanho da miniatura.
// O template é inerte. Substituímos as mídias antes de anexá-lo ao documento.
export function medirFonte(conteudo:HTMLElement, slide:Aula['slides'][number]) {
  const folha = conteudo.parentElement!
  const copia = folha.cloneNode(false) as HTMLElement
  copia.style.cssText = 'position:fixed;visibility:hidden;left:-20000px;top:0;contain:strict'
  copia.style.textAlign = folha.style.textAlign
  copia.dataset.fonte = folha.closest('[data-fonte]')?.getAttribute('data-fonte') ?? ''
  copia.dataset.tema = folha.closest('[data-tema]')?.getAttribute('data-tema') ?? ''
  const caixa = conteudo.cloneNode(false) as HTMLElement
  const modelo = document.createElement('template')
  modelo.innerHTML = slide.html
  const fotos = conteudo.querySelectorAll('img')
  modelo.content.querySelectorAll('img').forEach((img,i)=>{
    const foto = fotos[i]
    const ajuste = slide.imagens?.[i]
    const espaco = document.createElement('span')
    img.replaceWith(espaco)
    if (!foto?.naturalWidth) return
    const {largura,altura} = tamanho(foto.naturalWidth,foto.naturalHeight,ajuste?.escala)
    if (ajuste?.escala !== undefined || ajuste?.alinhamento) {
      // O corte da foto não conta como texto fora da margem. Reserve sua
      // altura somente quando ela deslocar conteúdo que vem depois.
      const resto = document.createRange()
      resto.selectNodeContents(modelo.content)
      resto.setStartAfter(espaco)
      espaco.style.display = 'block'
      espaco.style.height = (resto.toString().trim() ? altura : 0)+'px'
    } else {
      espaco.style.display = 'inline-block'
      espaco.style.verticalAlign = 'middle'
      espaco.style.maxWidth = '100%'
      espaco.style.width = largura+'px'
      espaco.style.height = altura+'px'
    }
  })
  caixa.append(modelo.content)
  copia.append(caixa)
  document.body.append(copia)
  try {
    const margem = parseFloat(getComputedStyle(copia).paddingTop)
    const resultado = ajustarFonte(slide.fonteTamanho, n=>{
      caixa.style.setProperty('--fator-fonte',String(n/100))
      return caixa.offsetHeight <= 720-2*margem && caixa.scrollWidth <= 1280-2*margem
    })
    conteudo.style.setProperty('--fator-fonte',String(resultado.percentual/100))
    conteudo.dataset.fonteAplicada = String(resultado.percentual)
    conteudo.dataset.excesso = String(resultado.excesso)
    return resultado
  } finally { copia.remove() }
}
