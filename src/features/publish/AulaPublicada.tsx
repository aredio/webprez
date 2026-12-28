import { useMemo } from 'react'
import { parseMarkdown } from '../parser'
import { Apresentador } from '../presenter/Apresentador'
import type { Copia } from './leitura'

export default function AulaPublicada({ copia, token }: { copia: Copia; token: string }) {
  const aula = useMemo(() => {
    try { return parseMarkdown(copia.markdown) }
    catch { return null }
  }, [copia])
  if (!aula) return <p role="alert">Não foi possível exibir esta aula.</p>
  if (!copia.markdown.trim()) return <p>A aula ainda não tem conteúdo.</p>
  return <>
    <title>{copia.titulo + ' · WebPrez'}</title>
    <Apresentador aula={aula} token={token}/>
  </>
}
