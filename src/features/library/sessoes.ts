import type { Licao } from '../../lib/supabase'
import { chaveDe, ler, rascunhos, type Copia } from './rascunhos'
import { inicial, situacao, fila, type Rascunho } from './sincronizar'

type Identidade = Pick<Licao,'owner_id'|'id'|'atualizado_em'>
type Enviar = (dados:Rascunho) => Promise<string|null>
const sessoes = new Map<string,ReturnType<typeof criar>>()
const eventos = new EventTarget()
// Só uma consulta em curso precisa saber se uma gravação terminou depois que ela começou.
let confirmacoes = 0
export async function lerParaAbrir<T>(ler: () => PromiseLike<T>) {
  for (;;) {
    const inicio = confirmacoes
    const resultado = await ler()
    if (inicio === confirmacoes) return resultado
  }
}

let revisao = 0
export const snapshot = () => revisao
export function observar(atualizar: () => void) {
  eventos.addEventListener('mudou',atualizar)
  return () => eventos.removeEventListener('mudou',atualizar)
}
export function semCopia() {
  return [...sessoes.values()].filter(s => !s.controle.atual().duravel)
}

function confirmarSaida(evento:Event) {
  evento.preventDefault()
  if (typeof BeforeUnloadEvent !== 'undefined' && evento instanceof BeforeUnloadEvent) evento.returnValue = true
}

function avisar() {
  if (typeof window !== 'undefined') {
    if (semCopia().length) window.addEventListener('beforeunload',confirmarSaida)
    else window.removeEventListener('beforeunload',confirmarSaida)
  }
  revisao++
  eventos.dispatchEvent(new Event('mudou'))
}

// A biblioteca pode ter lido o resumo antes de o primeiro envio terminar.
// O rascunho registra tanto essa origem quanto a última versão confirmada.
export function lerAula(aula:Identidade & {markdown?:string}) {
  const chave = chaveDe(aula)
  const sessao = sessoes.get(chave)
  if (sessao) return sessao.controle.atual()
  const e = inicial(aula.atualizado_em,aula.markdown ?? '')
  try {
    const local = ler(chave)
    if (local && (local.versao === aula.atualizado_em || local.origem === aula.atualizado_em)) {
      e.texto = local.texto
      e.servidor = {
        versao:local.versao,
        texto:local.versao === aula.atualizado_em ? aula.markdown : undefined,
      }
      e.copiaLocal = true
      e.envio = local.envio ?? 'parado'
      return situacao(e,false)
    }
  } catch { /* O texto do servidor continua disponível. */ }
  return {...situacao(e,false),texto:aula.markdown}
}

export async function conteudo(aula:Identidade, consultar:()=>Promise<Rascunho>) {
  const atual = lerAula(aula)
  if (atual.pendente && atual.texto !== undefined) return atual.texto
  const remoto = await consultar()
  return lerAula({...aula,markdown:remoto.texto,atualizado_em:remoto.versao}).texto ?? remoto.texto
}

export function pendente(aula:Identidade) {
  const atual = lerAula(aula)
  return atual.pendente ? atual.texto : undefined
}

function criar(aula:Licao, enviar:Enviar, restaurar?:Copia, sincronizada = false) {
  const local = rascunhos(aula,restaurar,sincronizada)
  const {chave,id,copias} = local
  const e = inicial(aula.atualizado_em,aula.markdown)

  function persistir(acao:()=>void) {
    try { acao() }
    catch { /* Verificar a cópia anterior também cobre falhas parciais. */ }
    e.copiaLocal = local.contem(e.texto)
  }

  const controle = fila(e, async dados => {
    const versao = await enviar(dados)
    if (versao) {
      confirmacoes++
      persistir(() => local.confirmar(dados.texto))
    }
    return versao
  }, avisar, dados => persistir(() => {
    if (local.guardar(dados) === 'conflito') controle.bloquear()
  }), ({texto}) => persistir(() => local.recuperar(texto)), continuar => {
    if (e.envio === 'falhou' && !e.conflito) persistir(local.falhou)
    if (!continuar) liberar()
  })

  function liberar() {
    if (sessoes.get(chave) !== sessao) return
    // A chave compartilhada pode ter mudado após a saída do editor.
    if (controle.atual().pendente) e.copiaLocal = local.contem(e.texto)
    if (controle.atual().liberar) sessoes.delete(chave)
  }
  const sessao = {
    chave, id, controle, copias, titulo:aula.titulo,
    aula: {id:aula.id,owner_id:aula.owner_id,atualizado_em:aula.atualizado_em},
    get texto() { return e.texto },
    get estado() { return controle.atual().mensagem },
    get bloqueado() { return controle.atual().bloqueado },
    alterar(texto:string) {
      if (!controle.atual().bloqueado) controle.alterar(texto)
    },
    async tentar() {
      if (e.conflito) {
        persistir(() => local.recuperar(e.texto))
        liberar()
        avisar()
      } else await controle.gravar()
    },
    descartar(c:Copia) {
      persistir(() => local.descartar(c))
      avisar()
    },
    entrar() {
      sessoes.set(chave,sessao)
      controle.iniciar()
      if (!controle.atual().duravel) avisar()
    },
    sair() {
      controle.encerrar()
      liberar()
      avisar()
    },
  }
  if (local.conflito) {
    e.conflito = true
    e.texto = local.texto
    e.copiaLocal = local.contem(e.texto)
  } else if (local.texto !== aula.markdown || restaurar) controle.alterar(local.texto)
  return sessao
}

export function abrirSessao(aula:Licao, enviar:Enviar, restaurar?:Copia, sincronizada = false) {
  const anterior = sessoes.get(chaveDe(aula))
  const atual = anterior?.controle.atual()
  const reutilizar = atual && (!atual.duravel || atual.envio === 'enviando' || (atual.pendente && !atual.conflito))
  const s = anterior && reutilizar ? anterior : criar(aula,enviar,restaurar,sincronizada)
  s.entrar()
  return s
}
