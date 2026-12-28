import { useEffect, useRef, useState } from 'react'
import { limitar, type Ajuste, type Alinhamento } from '../parser/imagens'
import { dimensionar, tamanho } from '../presenter/escala'
import s from './painel.module.css'

export function EscalaImagem({ img, ajuste, gravar, fechar, desfazer }: {
  img:HTMLImageElement; ajuste:Ajuste; gravar:(valor:Ajuste)=>void; fechar:()=>void; desfazer:()=>void
}) {
  const arrastando = useRef(false)
  const [temporario, variar] = useState<number>()
  const [numero, digitar] = useState<string>()
  const { escala, alinhamento } = ajuste
  const valor = temporario ?? escala
  const {largura,altura} = tamanho(img.naturalWidth,img.naturalHeight,valor)
  const [corte, avisar] = useState(false)
  useEffect(() => {
    const folha = img.closest('[data-conteudo]')?.parentElement
    if (!folha) return
    function medir() {
      const foto = img.getBoundingClientRect(), area = folha!.getBoundingClientRect()
      avisar(foto.left < area.left-0.5 || foto.right > area.right+0.5 ||
        foto.top < area.top-0.5 || foto.bottom > area.bottom+0.5)
    }
    const observer = new ResizeObserver(medir)
    observer.observe(img)
    medir()
    return () => observer.disconnect()
  }, [img,valor,alinhamento])
  function aplicar(n:number) {
    gravar({escala:limitar(n),alinhamento:alinhamento ?? 'centro'})
  }
  function finalizar() {
    if (!arrastando.current) return
    arrastando.current = false
    if (temporario !== undefined) aplicar(temporario)
    else dimensionar(img,ajuste)
    variar(undefined)
  }
  return <aside className={s.painel} aria-label="Tamanho da imagem" onKeyDown={e=>{
    if (e.key === 'Escape') fechar()
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='z') {e.preventDefault(); desfazer()}
  }}>
    <div className={s.titulo}>Tamanho da imagem<button onClick={fechar} aria-label="Fechar tamanho da imagem">×</button></div>
    <fieldset>
      <legend>{img.alt || 'Imagem'}</legend>
      <label>Escala · {valor === undefined ? 'Ajustar' : valor+'%'}
        <input autoFocus aria-label="Escala da imagem" type="range" min={10} max={200} value={valor ?? 100}
          onPointerDown={e=>{arrastando.current=true; e.currentTarget.setPointerCapture(e.pointerId)}}
          onPointerUp={finalizar} onLostPointerCapture={finalizar} onBlur={finalizar}
          onChange={e=>{
            const n = Number(e.target.value)
            if (!arrastando.current) return aplicar(n)
            variar(n)
            dimensionar(img,{escala:n,alinhamento})
          }}/>
      </label>
      <label>Porcentagem
        <input type="number" min={10} max={200} placeholder="Ajustar" value={numero ?? valor ?? ''}
          onChange={e=>digitar(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter') e.currentTarget.blur()}}
          onBlur={()=>{if(numero) aplicar(Number(numero)); digitar(undefined)}}/>
      </label>
      <div className={s.dupla}>
        <button onClick={()=>gravar({})}>Ajustar</button>
        {[50,100,200].map(n=><button key={n} onClick={()=>aplicar(n)}>{n}%</button>)}
      </div>
      <label>Alinhamento
        <select value={alinhamento ?? (escala ? 'centro' : '')} onChange={e=>gravar({escala,alinhamento:e.target.value as Alinhamento})}>
          <option value="" disabled>Do slide</option>
          <option value="esquerda">Esquerda</option><option value="centro">Centro</option><option value="direita">Direita</option>
        </select>
      </label>
      <output>{Math.round(largura)} × {Math.round(altura)} px no slide</output>
      {(corte || largura>1280 || altura>720) && <p role="status">Parte da imagem será cortada nas bordas.</p>}
      {valor && valor>100 && <p>Acima de 100%, a imagem pode perder nitidez.</p>}
      <button onClick={desfazer}>Desfazer</button>
    </fieldset>
  </aside>
}
