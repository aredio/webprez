import { medirFonte, type ResultadoFonte } from './fonte'
import { dimensionar } from './escala'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ativarVideos, carregarImagens } from './midia'
import type { Aula } from '../parser'
import s from './demo.module.css'

function luminosidade(hex: string, sombra: number) {
  const rgb = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  const [r,g,b] = rgb.match(/../g)!.map(v => parseInt(v,16) / 255 * (1 - sombra))
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
  return .2126*r + .7152*g + .0722*b
}

export function fundoEscuro(slide: Aula['slides'][number]) {
  const sombra = (slide.escurecimento ?? 0) / 100
  const cores = slide.gradiente ?? (slide.fundo ? [slide.fundo] : [])
  return cores.length ? cores.reduce((total, c) => total + luminosidade(c, sombra), 0) / cores.length < .179
    : slide.imagem || sombra >= .5 ? true : undefined
}

export const Folha = memo(function Folha({ slide, ativo = false, token, aoMedir }: { aoMedir?:(r:ResultadoFonte)=>void; slide: Aula['slides'][number]; ativo?: boolean; token?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fundo, definir] = useState('')
  const [erro, avisar] = useState(false)
  const html = useMemo(() => ({ __html: slide.html }), [slide.html])
  useEffect(() => {
    definir('')
    avisar(false)
    return carregarImagens(ref.current!, slide.imagem, definir, () => avisar(true), token)
  }, [slide.imagem, html, token])
  useEffect(() => {
    if (ativo) return ativarVideos(ref.current!)
  }, [ativo, html])
  useLayoutEffect(() => {
    const fotos = ref.current!.querySelectorAll('img')
    fotos.forEach((img,i) => {
      const aplicar = () => dimensionar(img,slide.imagens?.[i] ?? {})
      img.onload = aplicar
      aplicar()
    })
    return () => fotos.forEach(img => { img.onload = null })
  }, [html,slide.imagens])
  useLayoutEffect(() => {
    const alvo = ref.current!
    function recalcular() {
      const resultado = medirFonte(alvo, slide)
      aoMedir?.(resultado)
    }
    const tema = alvo.closest('[data-tema]')
    const observador = new MutationObserver(recalcular)
    if (tema) observador.observe(tema, { attributes:true, attributeFilter:['data-tema','data-fonte'] })
    alvo.addEventListener('load', recalcular, true)
    document.fonts.addEventListener('loadingdone', recalcular)
    recalcular()
    return () => {
      observador.disconnect()
      alvo.removeEventListener('load', recalcular, true)
      document.fonts.removeEventListener('loadingdone', recalcular)
    }
  }, [slide, aoMedir])
  const camadas: string[] = []
  if (slide.escurecimento) {
    const tinta = 'color-mix(in srgb, var(--preto) ' + slide.escurecimento + '%, transparent)'
    camadas.push('linear-gradient(' + tinta + ', ' + tinta + ')')
  }
  if (slide.gradiente) camadas.push('linear-gradient(135deg, ' + slide.gradiente.join(', ') + ')')
  if (fundo) camadas.push('url("' + fundo + '")')
  return (
    <div className={s.folha} data-escuro={fundoEscuro(slide)}
      data-variavel={!!(slide.imagem || slide.gradiente || (!slide.fundo && slide.escurecimento))}
      style={{ backgroundColor: slide.fundo, backgroundImage: camadas.join(', '),
        color: slide.cor, textAlign: slide.alinhamento }}>
      <div data-conteudo="" ref={ref} className={s.conteudo} dangerouslySetInnerHTML={html} />
      {(slide.creditos || erro) && <div className={s.creditos}>
        {erro && <span role="status">Mídia indisponível. </span>}{slide.creditos?.join(' • ')}
      </div>}
    </div>
  )
})
