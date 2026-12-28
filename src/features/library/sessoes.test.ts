import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const aula = { id:'a', subject_id:'m', owner_id:'p', titulo:'C', numero:1, atualizado_em:'v2', markdown:'novo' }
const chave = 'webprez.aula.p.a'
const dados: Record<string,string> = {}
beforeEach(() => {
  vi.useFakeTimers()
  vi.resetModules()
  Object.defineProperties(dados,{
    getItem:{configurable:true,value:(k:string) => dados[k] ?? null},
    setItem:{configurable:true,value:vi.fn((k:string,v:string) => {dados[k]=v})},
    removeItem:{configurable:true,value:(k:string) => {delete dados[k]}},
  })
  vi.stubGlobal('localStorage',dados)
})
afterEach(() => {
  for (const k of Object.keys(dados)) delete dados[k]
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const lento = async () => { await new Promise(resolve => setTimeout(resolve,100)); return 'v3' }

it('reabre na mesma fila e oferece a última edição à biblioteca durante o envio', async () => {
  const { abrirSessao, pendente } = await import('./sessoes')
  const enviar = vi.fn(lento)
  const s = abrirSessao(aula,enviar)
  s.alterar('um')
  void s.controle.gravar()
  s.alterar('dois')
  s.sair()
  expect(pendente(aula)).toBe('dois')
  const outra = abrirSessao(aula,enviar)
  expect(outra.controle).toBe(s.controle)
  expect(outra.texto).toBe('dois')
  outra.alterar('três')
  outra.sair()
  expect(enviar).toHaveBeenCalledTimes(1)
  await vi.runAllTimersAsync()
  expect(enviar.mock.calls).toEqual([[{texto:'um',versao:'v2'}],[{texto:'três',versao:'v3'}]])
  expect(pendente(aula)).toBeUndefined()
})

it('mantém a pendência após falha ao sair e retoma após recarregar', async () => {
  const { abrirSessao } = await import('./sessoes')
  const s = abrirSessao(aula,async () => { await lento(); throw Error() })
  s.alterar('offline')
  s.sair()
  await vi.advanceTimersByTimeAsync(500)
  vi.resetModules()
  const recarregado = await import('./sessoes')
  expect(recarregado.pendente(aula)).toBe('offline')
  const enviar = vi.fn(lento)
  const nova = recarregado.abrirSessao(aula,enviar)
  expect(nova.texto).toBe('offline')
  await vi.runAllTimersAsync()
  expect(enviar).toHaveBeenCalledOnce()
  expect(dados[chave]).toBeUndefined()
})

it('separa conflitos sucessivos antes de editar e conserva as cópias ao recarregar', async () => {
  for (const texto of ['primeiro','segundo']) {
    dados[chave]=JSON.stringify({texto,versao:'v1'})
    const { abrirSessao } = await import('./sessoes')
    const s = abrirSessao(aula,lento)
    expect(dados[chave]).toBeUndefined()
    s.alterar('edição')
    s.sair()
    await vi.runAllTimersAsync()
    vi.resetModules()
  }
  expect(Object.values(dados).sort()).toEqual(['primeiro','segundo'])
})

it('preserva o original e bloqueia a edição quando não consegue mover o conflito', async () => {
  const { abrirSessao } = await import('./sessoes')
  dados[chave]=JSON.stringify({texto:'antigo',versao:'v1'})
  vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  const s = abrirSessao(aula,lento)
  expect(s.bloqueado).toBe(true)
  s.alterar('outro')
  expect(JSON.parse(dados[chave]).texto).toBe('antigo')
  expect(s.texto).toBe('antigo')
})

it('só remove a recuperação depois de confirmar a restauração, mesmo com falha e recarga', async () => {
  const copia = {chave:chave+'.recuperacao.1',texto:'recuperado'}
  dados[copia.chave] = copia.texto
  const {abrirSessao} = await import('./sessoes')
  const s = abrirSessao(aula,async () => { await lento(); throw Error() },copia)
  s.sair()
  await vi.advanceTimersByTimeAsync(200)
  expect(dados[copia.chave]).toBe(copia.texto)
  vi.resetModules()
  const proxima = await import('./sessoes')
  const nova = proxima.abrirSessao(aula,lento)
  nova.sair()
  expect(dados[copia.chave]).toBe(copia.texto)
  await vi.runAllTimersAsync()
  expect(Object.keys(dados)).toEqual([])
})

it('não sobrescreve rascunho de outra aba surgido antes da digitação local', async () => {
  const {abrirSessao} = await import('./sessoes')
  const s = abrirSessao(aula,lento)
  dados[chave] = JSON.stringify({texto:'outra',versao:'v2',id:'outra'})
  s.alterar('minha')
  expect(JSON.parse(dados[chave]).texto).toBe('outra')
  expect(Object.values(dados)).toContain('minha')
})

it('preserva em memória para exportar a edição que excede a capacidade local', async () => {
  const {abrirSessao,pendente} = await import('./sessoes')
  const s = abrirSessao(aula,lento)
  vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  s.alterar('última')
  s.alterar('bloqueada')
  expect(s.bloqueado).toBe(true)
  expect(pendente(aula)).toBe('última')
})

it('uma leitura iniciada durante o envio não devolve a versão anterior após a confirmação', async () => {
  const {abrirSessao,lerParaAbrir} = await import('./sessoes')
  const s = abrirSessao(aula,lento)
  s.alterar('última')
  s.sair()
  const consultar = vi.fn().mockImplementationOnce(async () => {
    await new Promise(resolve => setTimeout(resolve,200))
    return aula
  }).mockResolvedValue({...aula,markdown:'última',atualizado_em:'v3'})
  const leitura = lerParaAbrir<typeof aula>(consultar)
  await vi.runAllTimersAsync()
  const nova = abrirSessao(await leitura,lento)
  expect(consultar).toHaveBeenCalledTimes(2)
  expect(nova.controle).not.toBe(s.controle)
  expect(nova.texto).toBe('última')
  expect(nova.controle.versaoSalva()).toBe('v3')
})

it('preserva a edição pendente que apareceu enquanto o professor comparava versões', async () => {
  const {abrirSessao} = await import('./sessoes')
  const copia = {chave:chave+'.recuperacao.1',texto:'restaurada'}
  dados[copia.chave] = copia.texto
  const inicial = abrirSessao(aula,lento)
  dados[chave] = JSON.stringify({texto:'de outra aba',versao:'v2',id:'outra'})
  const nova = abrirSessao(aula,lento,copia)
  inicial.sair()
  nova.sair()
  await vi.runAllTimersAsync()
  expect(Object.values(dados)).toContain('de outra aba')
})

function fechar() {
  const evento = new Event('beforeunload',{cancelable:true})
  window.dispatchEvent(evento)
  return evento.defaultPrevented
}

it('protege a biblioteca ao sair durante envio, falhar sem espaço, reabrir e tentar novamente', async () => {
  vi.stubGlobal('window',new EventTarget())
  const {abrirSessao,semCopia} = await import('./sessoes')
  const enviar = vi.fn(lento).mockImplementationOnce(async () => { await lento(); throw Error() })
  const s = abrirSessao(aula,enviar)
  vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  s.alterar('só na memória')
  void s.controle.gravar()
  s.sair()
  expect(fechar()).toBe(true)
  await vi.advanceTimersByTimeAsync(150)
  expect(fechar()).toBe(true)
  expect(semCopia().map(c => c.texto)).toEqual(['só na memória'])
  const nova = abrirSessao(aula,enviar)
  expect(nova).toBe(s)
  const envio = nova.tentar()
  expect(fechar()).toBe(true)
  await vi.advanceTimersByTimeAsync(150)
  await envio
  expect(enviar).toHaveBeenCalledTimes(2)
  expect(fechar()).toBe(false)
  expect(semCopia()).toEqual([])
})

it('mantém a proteção até a última aula em memória estar segura', async () => {
  vi.stubGlobal('window',new EventTarget())
  const {abrirSessao} = await import('./sessoes')
  const a = abrirSessao(aula,lento)
  const b = abrirSessao({...aula,id:'b'},lento)
  vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  a.alterar('um')
  b.alterar('dois')
  a.sair()
  await vi.advanceTimersByTimeAsync(150)
  expect(fechar()).toBe(true)
  b.sair()
  await vi.advanceTimersByTimeAsync(150)
  expect(fechar()).toBe(false)
})

it.each(['sucesso','erro','conflito'])('notifica fim do envio após conflito entre abas com %s', async resultado => {
  const {abrirSessao,observar} = await import('./sessoes')
  const s = abrirSessao(aula,async () => {
    await lento()
    if (resultado === 'erro') throw Error()
    return resultado === 'conflito' ? null : 'v3'
  })
  const estados:boolean[] = []
  const parar = observar(() => estados.push(s.controle.ocupado()))
  s.alterar('alteração')
  void s.controle.gravar()
  s.controle.bloquear()
  expect(estados.at(-1)).toBe(true)
  await vi.advanceTimersByTimeAsync(150)
  expect(estados.at(-1)).toBe(false)
  parar()
})

it.each([true,false])('libera a sessão inativa com cópia durável após envio com sucesso=%s', async sucesso => {
  const {abrirSessao} = await import('./sessoes')
  const s = abrirSessao(aula,async () => {
    await lento()
    if (!sucesso) throw Error()
    return 'v3'
  })
  s.alterar('última')
  s.sair()
  await vi.advanceTimersByTimeAsync(150)
  const nova = abrirSessao(aula,lento)
  expect(nova.controle).not.toBe(s.controle)
})

it('confere se outra aba substituiu a cópia antes de liberar o envio que falhou', async () => {
  vi.stubGlobal('window',new EventTarget())
  const {abrirSessao,semCopia} = await import('./sessoes')
  const s = abrirSessao(aula,async () => { await lento(); throw Error() })
  s.alterar('minha edição')
  s.sair()
  expect(fechar()).toBe(false)
  dados[chave] = JSON.stringify({texto:'outra edição',versao:'v2',id:'outra'})
  await vi.advanceTimersByTimeAsync(150)
  expect(fechar()).toBe(true)
  expect(semCopia()[0].texto).toBe('minha edição')
})

it('permite repetir o envio na biblioteca e libera a sessão após a confirmação', async () => {
  vi.stubGlobal('window',new EventTarget())
  const {abrirSessao,semCopia} = await import('./sessoes')
  const enviar = vi.fn(lento).mockRejectedValueOnce(Error())
  const s = abrirSessao(aula,enviar)
  vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  s.alterar('última')
  s.sair()
  await vi.advanceTimersByTimeAsync(10)
  const tentativa = semCopia()[0].tentar()
  await vi.advanceTimersByTimeAsync(150)
  await tentativa
  expect(fechar()).toBe(false)
  expect(abrirSessao({...aula,markdown:'última',atualizado_em:'v3'},lento)).not.toBe(s)
})

const combinacoes = ['editor','biblioteca'].flatMap(tela =>
  ['ok','cheio'].flatMap(armazenamento =>
    ['sucesso','falha'].map(envio => ({ tela, armazenamento, envio }))))

it.each(combinacoes)('$tela, armazenamento $armazenamento, envio com $envio', async ({ tela, armazenamento, envio }) => {
  vi.stubGlobal('window',new EventTarget())
  const { abrirSessao, lerAula, pendente, conteudo } = await import('./sessoes')
  const editor = tela === 'editor'
  const falhou = envio === 'falha'
  const cheio = armazenamento === 'cheio'
  const enviar = vi.fn(lento)
  if (falhou) enviar.mockImplementationOnce(async () => { await lento(); throw Error() })
  const s = abrirSessao(aula,enviar)
  if (cheio) vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  s.alterar('última edição')
  void s.controle.gravar()
  if (!editor) s.sair()
  expect(pendente(aula)).toBe('última edição')
  expect(fechar()).toBe(cheio)
  await vi.advanceTimersByTimeAsync(150)
  expect(s.bloqueado).toBe(cheio && falhou)
  expect(fechar()).toBe(cheio && falhou)
  const servidor = falhou ? aula : {...aula,atualizado_em:'v3',markdown:'última edição'}
  const atual = lerAula(servidor)
  const consultar = vi.fn(async () => ({texto:servidor.markdown,versao:servidor.atualizado_em}))
  expect(await conteudo(aula,consultar)).toBe('última edição')
  if (falhou) expect(consultar).not.toHaveBeenCalled()
  expect(atual.texto).toBe('última edição')
  expect(atual.versao).toBe(servidor.atualizado_em)
  expect(atual.pendente).toBe(falhou)
  expect(atual.duravel).toBe(!cheio || !falhou)
  if (falhou) {
    expect(atual.mensagem).toMatch(/falha/i)
    expect(atual.mensagem).toMatch(editor ? /automática/i : /manual/i)
    if (!editor) abrirSessao(aula,enviar)
    await vi.advanceTimersByTimeAsync(2000)
    expect(lerAula(servidor)).toMatchObject({texto:'última edição',versao:'v3',bloqueado:false,pendente:false})
  }
})

it('mantém o texto e a versão para exportar e duplicar com resumo anterior ao envio parcial', async () => {
  const {abrirSessao,pendente,lerAula,conteudo} = await import('./sessoes')
  const resumo = {...aula,atualizado_em:'v1'}
  const enviar = vi.fn().mockResolvedValueOnce('v2').mockRejectedValueOnce(Error())
  const s = abrirSessao(resumo,enviar)
  s.alterar('segunda')
  const gravacao = s.controle.gravar()
  s.alterar('terceira')
  s.sair()
  await gravacao
  const consultar = vi.fn(async () => ({texto:'segunda',versao:'v2'}))
  expect(await conteudo(resumo,consultar)).toBe('terceira')
  expect(consultar).not.toHaveBeenCalled()
  expect(pendente(resumo)).toBe('terceira')
  expect(lerAula(resumo)).toMatchObject({texto:'terceira',versao:'v2',pendente:true,envio:'falhou'})
  expect(lerAula(resumo).mensagem).toMatch(/manual/i)
})

it('explica a falha manual na biblioteca e não promete uma tentativa automática', async () => {
  const {abrirSessao} = await import('./sessoes')
  const enviar = vi.fn().mockRejectedValue(Error())
  const s = abrirSessao(aula,enviar)
  vi.mocked(localStorage.setItem).mockImplementation(() => { throw Error() })
  s.alterar('sem cópia')
  s.sair()
  await vi.advanceTimersByTimeAsync(1)
  await s.tentar()
  expect(s.estado).toMatch(/falha.*manual/i)
  await vi.advanceTimersByTimeAsync(60000)
  expect(enviar).toHaveBeenCalledTimes(2)
})

it('mantém o conflito bloqueado mesmo após a confirmação do envio em trânsito', async () => {
  const {abrirSessao} = await import('./sessoes')
  const s = abrirSessao(aula,lento)
  s.alterar('local')
  void s.controle.gravar()
  s.controle.bloquear()
  await vi.advanceTimersByTimeAsync(200)
  expect(s.bloqueado).toBe(true)
  expect(s.estado).toContain('Conflito')
})

it('preserva desfazer durante o envio quando o resumo ainda traz o texto original', async () => {
  const {abrirSessao,conteudo} = await import('./sessoes')
  const enviar = vi.fn().mockResolvedValueOnce('v3').mockRejectedValueOnce(Error())
  const s = abrirSessao(aula,enviar)
  s.alterar('intermediária')
  const envio = s.controle.gravar()
  s.alterar(aula.markdown)
  s.sair()
  await envio
  const consulta = vi.fn(async () => ({versao:'v3',texto:'intermediária'}))
  expect(await conteudo(aula,consulta)).toBe(aula.markdown)
  expect(consulta).not.toHaveBeenCalled()
})

it('informa que a falha durante um conflito não terá nova tentativa automática', async () => {
  const {abrirSessao} = await import('./sessoes')
  const s = abrirSessao(aula,async () => { throw Error() })
  s.alterar('edição')
  const envio = s.controle.gravar()
  s.controle.bloquear()
  await envio
  expect(s.estado).toMatch(/falha/i)
  expect(s.estado).toMatch(/sem nova tentativa automática/i)
  expect(s.bloqueado).toBe(true)
})
