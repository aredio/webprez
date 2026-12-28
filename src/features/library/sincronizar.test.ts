import { afterEach, expect, it, vi } from 'vitest'
import { fila, recuperarRemoto } from './sincronizar'

const aula = { id:'a', subject_id:'m', owner_id:'p', titulo:'C', numero:1, atualizado_em:'v2', markdown:'novo' }
afterEach(() => { vi.useRealTimers() })

it('abre o servidor quando o rascunho está desatualizado e preserva a cópia para exportação', () => {
  expect(recuperarRemoto(aula,{versao:'v1',texto:'antigo'}))
    .toEqual({ texto:'novo', pendente:false, antigo:'antigo' })
  expect(recuperarRemoto(aula,{versao:'v2',texto:'edição'}))
    .toMatchObject({ texto:'edição', pendente:true })
})

it('serializa gravações e atualiza a versão após uma edição em trânsito', async () => {
  vi.useFakeTimers()
  const enviar = vi.fn().mockResolvedValueOnce('v2').mockResolvedValueOnce('v3')
  const guardar = vi.fn()
  const f = fila('v1',enviar,vi.fn(),guardar)
  f.alterar('a')
  const primeira = f.gravar()
  f.alterar('b')
  await primeira
  await vi.runAllTimersAsync()
  expect(enviar.mock.calls).toEqual([[{versao:'v1',texto:'a'}],[{versao:'v2',texto:'b'}]])
  expect(guardar).toHaveBeenLastCalledWith(null)
})

it('repete em falha de rede e bloqueia no conflito de versão', async () => {
  vi.useFakeTimers()
  const enviar = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(null)
  const status = vi.fn()
  const f = fila('v1',enviar,status,vi.fn())
  f.alterar('local')
  await vi.runAllTimersAsync()
  expect(status).toHaveBeenLastCalledWith(expect.stringContaining('Conflito'))
  f.alterar('ainda local')
  await f.gravar()
  expect(enviar).toHaveBeenCalledTimes(2)
})

it('interrompe o envio ao detectar outra aba', async () => {
  vi.useFakeTimers()
  const enviar = vi.fn()
  const f = fila('v1',enviar,vi.fn(),vi.fn())
  f.alterar('a')
  f.bloquear()
  await vi.runAllTimersAsync()
  expect(enviar).not.toHaveBeenCalled()
})

it('preserva cada edição em cópia separada após conflito', async () => {
  const guardar = vi.fn(), recuperar = vi.fn()
  const f = fila('v1', async () => null, vi.fn(), guardar, recuperar)
  f.alterar('antes')
  await f.gravar()
  f.alterar('depois')
  expect(recuperar.mock.calls.map(([r]) => r.texto)).toEqual(['antes','depois'])
  expect(guardar).toHaveBeenCalledTimes(1)
})

it('só sincroniza a aba limpa após confirmação e protege a edição concorrente', async () => {
  const f = fila('v1',vi.fn(),vi.fn(),vi.fn(),vi.fn())
  const ler = vi.fn(async () => aula), abrir = vi.fn()
  await f.outraAba(false, ler, abrir)
  expect(f.versaoSalva()).toBe('v1')
  expect(ler).not.toHaveBeenCalled()
  await f.outraAba(true, ler, abrir)
  expect(abrir).toHaveBeenCalledWith(aula)
  f.alterar('local')
  await f.outraAba(false, ler, abrir)
  await f.gravar()
  expect(abrir).toHaveBeenCalledTimes(1)
  expect(f.versaoSalva()).toBeNull()
})

it('ignora a leitura atrasada da outra aba após salvar uma edição mais recente', async () => {
  const abrir = vi.fn()
  const f = fila('v1',async () => 'v3',vi.fn(),vi.fn())
  let concluir!: (valor: typeof aula) => void
  const leitura = f.outraAba(true, () => new Promise(resolve => { concluir = resolve }), abrir)
  f.alterar('edição')
  await f.gravar()
  concluir(aula)
  await leitura
  expect(abrir).not.toHaveBeenCalled()
})

it('drena a última edição ao sair durante uma gravação lenta', async () => {
  vi.useFakeTimers()
  const enviar = vi.fn(async () => {
    await new Promise(resolve => setTimeout(resolve,100))
    return 'v3'
  })
  const f = fila('v2',enviar,vi.fn(),vi.fn())
  f.alterar('primeira')
  void f.gravar()
  f.alterar('última')
  void f.gravar()
  f.encerrar()
  await vi.runAllTimersAsync()
  expect(enviar.mock.calls).toEqual([[{texto:'primeira',versao:'v2'}],[{texto:'última',versao:'v3'}]])
})
