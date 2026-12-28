import type { Licao } from '../../lib/supabase'

export type Rascunho = { versao: string; texto: string }
type Enviar = (dados: Rascunho) => Promise<string | null>

export function recuperarRemoto(aula: Licao, local: Rascunho | null) {
  const diferente = !!local && local.texto !== aula.markdown
  const conflito = diferente && local.versao !== aula.atualizado_em
  return {
    texto: diferente && !conflito ? local.texto : aula.markdown,
    pendente: diferente && !conflito,
    antigo: conflito ? local.texto : undefined,
  }
}

export function fila(versao: string, enviar: Enviar, informar: (estado: string) => void,
  guardar: (dados: Rascunho | null) => void, recuperar?: (dados: Rascunho) => void) {
  let texto: string | undefined
  let consulta = 0
  let ocupado = false
  let conflito = false
  let encerrado = false
  let timer: ReturnType<typeof setTimeout>
  let atraso = 1500
  function agendar(ms: number) {
    clearTimeout(timer)
    if (!encerrado && !conflito) timer = setTimeout(gravar, ms)
  }
  function bloquear() {
    conflito = true
    if (texto !== undefined) recuperar?.({ versao, texto })
    clearTimeout(timer)
    informar('Conflito entre versões. Confira a cópia de recuperação.')
  }
  async function gravar() {
    if (ocupado || conflito || texto === undefined) return
    ocupado = true
    const enviado = texto
    informar('Salvando…')
    try {
      const nova = await enviar({ versao, texto: enviado })
      if (!nova) return bloquear()
      consulta++
      versao = nova
      atraso = 1500
      if (conflito) return
      if (texto === enviado) {
        texto = undefined
        guardar(null)
        informar('Salvo no Supabase')
      } else {
        guardar({ versao, texto })
        agendar(0)
      }
    } catch {
      if (!conflito) {
        informar('Falha ao salvar. Nova tentativa automática…')
        agendar(atraso)
        atraso = Math.min(30000, atraso * 2)
      }
    } finally { ocupado = false }
  }
  return {
    async outraAba(salvou: boolean, ler: () => Promise<Licao>, abrir: (aula: Licao) => void) {
      if (conflito || encerrado) return
      if (texto !== undefined) return bloquear()
      if (!salvou) return
      const pedido = ++consulta
      try {
        const aula = await ler()
        if (encerrado || conflito || pedido !== consulta || aula.atualizado_em === versao) return
        if (texto !== undefined) return bloquear()
        abrir(aula)
      } catch {
        if (!encerrado && !conflito && texto === undefined) informar('Falha ao sincronizar. Recarregue a aula.')
      }
    },
    alterar(valor: string) {
      texto = valor
      if (conflito) recuperar?.({ versao, texto })
      else {
        informar('Alterações pendentes')
        guardar({ versao, texto })
        agendar(650)
      }
    },
    versaoSalva: () => !ocupado && !conflito && texto === undefined ? versao : null,
    gravar, bloquear,
    iniciar() { encerrado = false },
    encerrar() {
      encerrado = true
      clearTimeout(timer)
    },
  }
}
