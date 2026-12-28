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

export type Estado = {
  texto: string
  servidor: {versao:string; texto:string | undefined}
  copiaLocal: boolean
  envio: 'parado' | 'enviando' | 'falhou'
  conflito: boolean
}

export function inicial(versao:string, texto:string): Estado {
  return { texto, servidor:{versao,texto}, copiaLocal:false, envio:'parado', conflito:false }
}

export function situacao(e:Estado, editor:boolean) {
  const enviando = e.envio === 'enviando'
  const pendente = e.texto !== e.servidor.texto || enviando
  const duravel = !pendente || e.copiaLocal
  let mensagem = pendente ? 'Sincronização pendente' : 'Salvo no Supabase'
  if (enviando) mensagem = 'Salvando…'
  if (e.envio === 'falhou') mensagem = editor
    ? 'Falha ao salvar. Nova tentativa automática…'
    : 'Falha ao salvar. Faça uma nova tentativa manual.'
  if (e.conflito) {
    mensagem = 'Conflito entre versões. '
    if (e.envio === 'falhou') mensagem += 'Falha ao salvar. Sem nova tentativa automática. '
    mensagem += duravel ? 'Compare as versões antes de restaurar.' : 'Falha ao guardar a cópia. Tente de novo manualmente.'
  }
  return {
    texto:e.texto, versao:e.servidor.versao, envio:e.envio, conflito:e.conflito, mensagem, pendente, duravel,
    bloqueado:e.conflito || !duravel,
    tentar:!enviando && (!duravel || (!e.conflito && e.envio === 'falhou')),
    restaurar:!enviando && duravel && (e.conflito || !pendente),
    liberar:!editor && !enviando && duravel,
  }
}

export function fila(base: string | Estado, enviar: Enviar, informar: (estado: string) => void,
  guardar: (dados: Rascunho | null) => void, recuperar?: (dados: Rascunho) => void,
  aoFinalizar?: (continuar: boolean) => void) {
  const e = typeof base === 'string' ? inicial(base,'') : base
  let consulta = 0
  let editor = true
  let timer: ReturnType<typeof setTimeout>
  let atraso = 1500
  const atual = () => situacao(e,editor)
  const ocupado = () => e.envio === 'enviando'
  const dados = () => ({versao:e.servidor.versao,texto:e.texto})
  function agendar(ms: number) {
    clearTimeout(timer)
    if (editor && !e.conflito) timer = setTimeout(gravar, ms)
  }
  function bloquear() {
    e.conflito = true
    clearTimeout(timer)
    if (atual().pendente) recuperar?.(dados())
    informar(atual().mensagem)
  }
  async function gravar() {
    if (ocupado() || e.conflito || !atual().pendente) return
    clearTimeout(timer)
    e.envio = 'enviando'
    const enviado = dados()
    informar(atual().mensagem)
    let continuar = false
    try {
      const versao = await enviar(enviado)
      if (!versao) return bloquear()
      consulta++
      e.servidor = {versao,texto:enviado.texto}
      atraso = 1500
      if (e.conflito) return
      continuar = e.texto !== enviado.texto
      guardar(continuar ? dados() : null)
    } catch {
      e.envio = 'falhou'
      if (!e.conflito) {
        agendar(atraso)
        atraso = Math.min(30000, atraso * 2)
      }
    } finally {
      if (ocupado()) e.envio = 'parado'
      aoFinalizar?.(continuar)
      informar(atual().mensagem)
    }
    if (continuar) await gravar()
  }
  return {
    atual,
    async outraAba(salvou: boolean, ler: () => Promise<Licao>, abrir: (aula: Licao) => void) {
      if (e.conflito || !editor) return
      if (atual().pendente) return bloquear()
      if (!salvou) return
      const pedido = ++consulta
      try {
        const aula = await ler()
        if (!editor || e.conflito || pedido !== consulta || aula.atualizado_em === e.servidor.versao) return
        if (atual().pendente) return bloquear()
        abrir(aula)
      } catch {
        if (editor && !e.conflito && !atual().pendente) informar('Falha ao sincronizar. Recarregue a aula.')
      }
    },
    alterar(valor: string) {
      e.texto = valor
      if (e.conflito) return bloquear()
      if (!ocupado()) e.envio = 'parado'
      guardar(atual().pendente ? dados() : null)
      if (atual().pendente) agendar(650)
      informar(atual().mensagem)
    },
    versaoSalva() {
      const a = atual()
      return a.conflito || a.pendente ? null : a.versao
    },
    gravar, bloquear, ocupado,
    iniciar() {
      editor = true
      if (atual().pendente && !ocupado()) agendar(650)
    },
    encerrar() {
      editor = false
      clearTimeout(timer)
      void gravar()
    },
  }
}
