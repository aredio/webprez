import type { Licao } from '../../lib/supabase'
import { recuperarRemoto, type Rascunho } from './sincronizar'

export type Copia = { chave:string; texto:string }
type Local = Rascunho & {
  id?:string
  origem?:string
  envio?:'parado'|'falhou'
  restaurando?:Copia
}

export const chaveDe = (a:Pick<Licao,'owner_id'|'id'>) => 'webprez.aula.' + a.owner_id + '.' + a.id

export function ler(chave:string): Local | null {
  const valor = JSON.parse(localStorage.getItem(chave) ?? 'null')
  if (valor !== null && (typeof valor.texto !== 'string' || typeof valor.versao !== 'string')) throw Error()
  return valor
}

export function rascunhos(aula:Licao, restaurar?:Copia, sincronizada = false) {
  const chave = chaveDe(aula)
  const prefixo = chave + '.recuperacao.'
  const id = prefixo + crypto.randomUUID()
  const copias:Copia[] = []
  let local:Local | null = null
  let conflito = false

  function arquivar(destino:string, texto:string) {
    localStorage.setItem(destino,texto)
    const antiga = copias.find(c => c.chave === destino)
    if (antiga) antiga.texto = texto
    else copias.push({chave:destino,texto})
  }

  try {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(prefixo)) copias.push({chave:k,texto:localStorage.getItem(k)!})
    }
    if (!sincronizada) local = ler(chave)
    // A comparação pode ter ficado aberta enquanto outra aba escrevia.
    const antigo = restaurar ? local?.texto : recuperarRemoto(aula,local).antigo
    if (antigo !== undefined) {
      arquivar(prefixo + crypto.randomUUID(),antigo)
      const atual = ler(chave)
      if (atual?.texto === antigo && atual.id === local?.id && atual.versao === local?.versao)
        localStorage.removeItem(chave)
      local = null
    }
  } catch { conflito = true }

  let esperado = local?.id
  let restaurando = restaurar ?? local?.restaurando
  const origem = aula.atualizado_em
  function limpar() {
    if (ler(chave)?.id === id) localStorage.removeItem(chave)
  }
  function descartar(c:Copia) {
    if (!c.chave.startsWith(prefixo) || localStorage.getItem(c.chave) !== c.texto) return
    localStorage.removeItem(c.chave)
    const i = copias.findIndex(item => item.chave === c.chave)
    if (i >= 0) copias.splice(i,1)
  }
  return {
    chave, id, copias, conflito,
    texto: conflito ? local?.texto ?? aula.markdown : restaurar?.texto ?? local?.texto ?? aula.markdown,
    contem(texto:string) {
      try {
        return ler(chave)?.texto === texto ||
          copias.some(c => c.texto === texto && localStorage.getItem(c.chave) === texto)
      } catch { return false }
    },
    guardar(dados:Rascunho | null) {
      if (!dados) { limpar(); return }
      const atual = ler(chave)
      if (atual && atual.id !== esperado) return 'conflito'
      const registro:Local = {...dados,id,origem,restaurando,envio:'parado'}
      localStorage.setItem(chave,JSON.stringify(registro))
      esperado = id
    },
    falhou() {
      const atual = ler(chave)
      if (atual?.id === id) localStorage.setItem(chave,JSON.stringify({...atual,envio:'falhou'}))
    },
    recuperar(texto:string) {
      arquivar(id,texto)
      limpar()
    },
    confirmar(texto:string) {
      if (restaurando?.texto === texto) {
        descartar(restaurando)
        restaurando = undefined
      }
    },
    descartar,
  }
}
