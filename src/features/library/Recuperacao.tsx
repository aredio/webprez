import { useState } from 'react'
import { Aviso, Modal } from '../../components'
import { db, type Licao } from '../../lib/supabase'
import { exportar } from './arquivos'

export function Recuperacao({ aula, texto, restaurar, permitir, descartar }: {
  aula: Licao; texto: string; restaurar: (aula: Licao) => void; permitir:boolean; descartar?:()=>void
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
    {descartar && <button onClick={() => {
      if (confirm('Descartar definitivamente esta cópia de recuperação?')) descartar()
    }}>Descartar cópia</button>}
    {remota && <Modal titulo="Comparar versões" fechar={() => definir(undefined)}>
      <label>Servidor<textarea readOnly rows={8} value={remota.markdown}/></label>
      <label>Recuperação<textarea readOnly rows={8} value={texto}/></label>
      <button disabled={!permitir} onClick={() => {
        if (confirm('Substituir a edição atual e salvar a cópia no servidor?')) restaurar(remota)
      }}>Restaurar cópia</button>
    </Modal>}
  </Aviso>
}
