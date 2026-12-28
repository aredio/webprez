import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configurado = (url?.startsWith('https://') || url?.startsWith('http://127.0.0.1:')) && chave?.startsWith('sb_publishable_')
const cliente = configurado ? createClient(url, chave, {
  auth: { detectSessionInUrl: false },
}) : null

export function db() {
  if (!cliente) throw new Error('Configure o Supabase antes de acessar a biblioteca.')
  return cliente
}

export type Materia = { id: string; nome: string; cor: string; ordem: number }
export type Resumo = { id: string; subject_id: string; numero: number; titulo: string; atualizado_em: string }
export type Licao = Resumo & { owner_id: string; markdown: string }
