import type { Element, Root } from 'hast'

export type Alinhamento = 'esquerda' | 'centro' | 'direita'
export type Ajuste = { escala?:number; alinhamento?:Alinhamento }
export type Imagem = Ajuste & { de:number; ate:number }

export const limitar = (n:number) => Math.min(200, Math.max(10, Math.round(n)))

export function imagensDoSlide(raiz:Root, fonte:string) {
  const imagens:Imagem[] = []
  function visitar(no:Root | Element) {
    no.children.forEach((filho,i) => {
      if (filho.type !== 'element') return
      if (filho.tagName !== 'img') return visitar(filho)
      const de = filho.position!.end.offset!
      const imagem:Imagem = {de,ate:de}
      imagens.push(imagem)
      const proximo = no.children[i+1]
      const atributo = fonte.slice(de).match(/^\{([^{}\n]*=[^{}\n]*)\}/)
      if (!atributo || proximo?.type !== 'text' || !proximo.value.startsWith(atributo[0])) return
      imagem.ate += atributo[0].length
      proximo.value = proximo.value.slice(atributo[0].length)
      for (const par of atributo[1].split(/\s+/)) {
        const [campo,valor,extra] = par.split('=')
        if (extra !== undefined) continue
        if (campo === 'escala' && /^-?\d+$/.test(valor)) imagem.escala = limitar(Number(valor))
        if (campo === 'alinhamento' && ['esquerda','centro','direita'].includes(valor))
          imagem.alinhamento = valor as Alinhamento
      }
    })
  }
  visitar(raiz)
  return imagens
}

export function alterarImagem(inicio:number, imagem:Imagem, ajuste:Ajuste) {
  const {escala,alinhamento} = ajuste
  const partes = [escala === undefined ? '' : 'escala='+limitar(escala),
    alinhamento ? 'alinhamento='+alinhamento : ''].filter(Boolean)
  return {from:inicio+imagem.de,to:inicio+imagem.ate,insert:partes.length ? '{'+partes.join(' ')+'}' : ''}
}
