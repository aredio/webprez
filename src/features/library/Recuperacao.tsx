import { useState } from 'react'
import { Aviso, Modal } from '../../components'
import { db, type Licao } from '../../lib/supabase'
import { exportar } from './arquivos'

export function copias(prefixo: string) {
  try {
    return Object.keys(localStorage).filter(k => k.startsWith(prefixo))
      .map(k => ({ chave:k, texto:localStorage.getItem(k)! }))
  } catch { return [] }
}

export function Recuperacao({ aula, texto, restaurar }: {
  aula: Licao; texto: string; restaurar: (aula: Licao, texto: string) => void
}) {
  const [remota, definir] = useState<Licao>()
  const [estado, informar] = useState('')
  async function comparar() {
    informar('Carregando…')
    const {data,error} = await db().from('lessons').select('*').eq('id',aula.id).single()
    informar(error ? 'Erro ao consultar a aula.' : '')
    if (data) definir(data)
  }
  return <Aviso>Cópia de recuperação disponível.{' '}
    <button onClick={comparar}>Comparar e restaurar</button>{' '}
    <button onClick={() => exportar(aula.titulo + '-rascunho', texto)}>Exportar cópia</button> {estado}
    {remota && <Modal titulo="Comparar versões" fechar={() => definir(undefined)}>
      <label>Servidor<textarea readOnly rows={8} value={remota.markdown}/></label>
      <label>Recuperação<textarea readOnly rows={8} value={texto}/></label>
      <button onClick={() => {
        if (confirm('Substituir a edição atual e salvar a cópia no servidor?')) restaurar(remota, texto)
      }}>Restaurar cópia</button>
    </Modal>}
  </Aviso>
}
