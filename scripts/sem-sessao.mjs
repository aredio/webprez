import { loadEnv } from 'vite'
import assert from 'node:assert/strict'

const env = loadEnv('development', process.cwd())
const base = process.env.API_LOCAL || env.VITE_SUPABASE_URL + '/rest/v1'
const headers = process.env.API_LOCAL ? {} : { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY }
for (const tabela of ['subjects','lessons']) {
  const resposta = await fetch(base + '/' + tabela + '?select=id&limit=1', { headers })
  const corpo = await resposta.json()
  assert.ok([401,403].includes(resposta.status) && corpo.code === '42501',
    tabela + ': esperava acesso negado pelo PostgreSQL. HTTP ' + resposta.status)
  console.log(tabela, resposta.status, corpo.code, 'sem acesso')
}
