import { afterEach, expect, it, vi } from 'vitest'
import { fila } from '../library/sincronizar'
import { lerPublicacao } from './leitura'
import { matrizQr } from './qr'
import midia from '../../../api/midia-publicada'

const token = 'a'.repeat(64)
const origem = 'https://projeto.test'
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

it('recusa identificadores e prefixos sem consultar o banco', async () => {
  const rede = vi.fn()
  vi.stubGlobal('fetch',rede)
  for (const valor of ['1', '%', token.slice(1), token+'0']) {
    expect(await lerPublicacao(valor, new AbortController().signal)).toBeNull()
  }
  expect(rede).not.toHaveBeenCalled()
})

it('consulta apenas a RPC anônima, sem cookies nem sessão do professor', async () => {
  vi.stubEnv('VITE_SUPABASE_URL',origem)
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY','sb_publishable_teste')
  const rede = vi.fn().mockResolvedValue(Response.json({ titulo:'Teste', markdown:'# Cópia' }))
  vi.stubGlobal('fetch',rede)
  const copia = await lerPublicacao(token,new AbortController().signal)
  expect(copia?.markdown).toBe('# Cópia')
  expect(rede).toHaveBeenCalledWith(origem+'/rest/v1/rpc/ler_publicacao',expect.objectContaining({
    method:'POST',credentials:'omit',cache:'no-store',body:JSON.stringify({p_token:token}),
    headers:{apikey:'sb_publishable_teste','Content-Type':'application/json'},
  }))
})

it('bloqueia publicação enquanto o salvamento está pendente ou em conflito',async () => {
  const enviar = vi.fn().mockResolvedValueOnce('nova').mockResolvedValueOnce(null)
  const f = fila('original',enviar,vi.fn(),vi.fn())
  f.alterar('Mudou')
  expect(f.versaoSalva()).toBeNull()
  await f.gravar()
  expect(f.versaoSalva()).toBe('nova')
  f.alterar('Outro')
  await f.gravar()
  expect(f.versaoSalva()).toBeNull()
  f.encerrar()
})

it('não acessa o Storage quando a RPC não autoriza o arquivo', async () => {
  vi.stubEnv('VITE_SUPABASE_URL',origem)
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY','sb_publishable_teste')
  vi.stubEnv('SUPABASE_SECRET_KEY','sb_secret_teste')
  const rede = vi.fn().mockResolvedValue(Response.json(null))
  vi.stubGlobal('fetch',rede)
  const arquivo = '1'.repeat(36)+'/'+'2'.repeat(36)+'.jpg'
  const r = await midia.fetch(new Request(origem+'/api/midia-publicada?token='+token+'&arquivo='+arquivo))
  expect(r.status).toBe(404)
  expect(rede).toHaveBeenCalledTimes(1)
  expect(String(rede.mock.calls[0][0])).toContain('/rpc/ler_publicacao')
  expect(r.headers.get('cache-control')).toContain('no-store')
})

it('gera QR 8-L local com a matriz de referência para o link', () => {
  const matriz = matrizQr('https://example.org/a/'+'a'.repeat(68)+'/1')!
  expect(matriz).toHaveLength(49)
  expect(matriz.every(linha=>linha.length === 49)).toBe(true)
  // Vetor comparado com libqrencode, após normalização da máscara.
  expect(matriz.flat().filter(Boolean)).toHaveLength(1186)
  expect(matriz.flat().reduce((n,b,i) => b ? n+i : n,0)).toBe(1428902)
  expect(matrizQr('a'.repeat(193))).toBeNull()
})
