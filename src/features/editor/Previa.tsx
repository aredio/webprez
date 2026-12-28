import { memo, useEffect, useRef, useState } from 'react'
import type { Aula } from '../parser'
import { Folha } from '../presenter/Folha'
import s from './editor.module.css'

export const Previa = memo(function Previa({ slide, mini = false, editar }: {
  slide: Aula['slides'][number]; mini?: boolean; editar?:(img:HTMLImageElement,n:number)=>void
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const [excesso, sinalizar] = useState(false)
  useEffect(() => {
    if (!editar) return
    const fotos = caixa.current!.querySelectorAll('img')
    const limpar = Array.from(fotos,(img,n) => {
      img.tabIndex = 0
      img.setAttribute('role','button')
      img.setAttribute('aria-label','Ajustar imagem '+(n+1)+' '+img.alt)
      function abrir(evento:Event) {
        evento.preventDefault()
        if (img.naturalWidth) editar?.(img,n)
      }
      function tecla(e:KeyboardEvent) {
        if (e.key === 'Enter' || e.key === ' ') abrir(e)
      }
      img.addEventListener('click',abrir)
      img.addEventListener('keydown',tecla)
      return () => {
        img.removeEventListener('click',abrir)
        img.removeEventListener('keydown',tecla)
      }
    })
    return () => limpar.forEach(fn=>fn())
  }, [slide,editar])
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
