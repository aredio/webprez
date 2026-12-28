import { memo, useEffect, useRef, useState } from 'react'
import type { Aula } from '../parser'
import { Folha } from '../presenter/Folha'
import s from './editor.module.css'

export const Previa = memo(function Previa({ slide, mini = false }: {
  slide: Aula['slides'][number]; mini?: boolean
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const [excesso, sinalizar] = useState(false)
  useEffect(() => {
    const elemento = caixa.current!
    const escala = elemento.firstElementChild as HTMLElement
    const folha = escala.firstElementChild!
    const observar = new ResizeObserver(() => {
      escala.style.transform = 'scale(' + elemento.clientWidth / 1280 + ')'
      if (!mini) sinalizar(folha.scrollHeight > 720 || folha.scrollWidth > 1280)
    })
    observar.observe(elemento)
    if (!mini) observar.observe(folha.firstElementChild!)
    return () => observar.disconnect()
  }, [mini, slide])
  return <div className={s.previa} ref={caixa}>
    <div className={s.escala} inert={mini}><Folha slide={slide}/></div>
    {!mini && !slide.html && <span className={s.vazio}>Slide vazio</span>}
    {excesso && <span className={s.alerta} role="alert">O conteúdo ultrapassa o slide.</span>}
  </div>
})
