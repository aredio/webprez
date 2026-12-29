export const temas = ['Claro', 'Escuro', 'Quadro'] as const
export const fontes = ['Montserrat', 'Caladea'] as const
export const efeitos = { none: 'Nenhuma', fade: 'Esmaecer', slide: 'Deslizar', zoom: 'Zoom' }
export const paleta = { destaque: 'Destaque', azul: 'Azul', verde: 'Verde', rosa: 'Rosa', violeta: 'Violeta' }
export const alinhamentos = { centro: 'center', esquerda: 'left', direita: 'right' } as const
export const diretiva = /^([ \t]*<!--[ \t]*slide:)(.*?)(-->[ \t]*)$/m

export function hex(valor?: string) {
  return valor && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(valor) ? valor : undefined
}

export function imagem(valor: string) {
  if (!valor || /[\s"'<>\\]/.test(valor)) return
  if (/^\/(?!\/)/.test(valor)) return valor
  try {
    const url = new URL(valor)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch { return }
}

export function aparencia(dados: Map<string,string>) {
  const valor = dados.get('fundo')
  const partes = valor?.match(/^gradiente\(([^,]+),([^,]+)\)$/)
  const gradiente = partes && hex(partes[1]) && hex(partes[2]) ? [partes[1], partes[2]] : undefined
  const foto = valor?.match(/^imagem\((.+)\)$/)?.[1]
  const intensidade = dados.get('escurecimento')
  return {
    fundo: hex(valor), gradiente, imagem: foto ? imagem(foto) : undefined,
    cor: hex(dados.get('cor')),
    escurecimento: intensidade && /^(?:\d{1,2}|100)$/.test(intensidade) ? Number(intensidade) : undefined,
  }
}

export function tamanhoFonte(valor:string) {
  if (/^-?\d+%$/.test(valor)) return Math.max(50, Math.min(200, Number(valor.slice(0,-1))))
}
