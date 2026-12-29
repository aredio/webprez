import { EscalaImagem } from './EscalaImagem'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Documento } from '../library/Abrir'
import { exportar } from '../library/arquivos'
import { Botao } from '../../components'
import { useEditor } from './useEditor'
import { Publicar } from '../publish/Publicar'
import { Painel } from './Painel'
import { Previa } from './Previa'
import s from './editor.module.css'

const MidiaModal = lazy(() => import('../media/MidiaModal'))
const Apresentador = lazy(() => import('../presenter/Apresentador').then(m => ({ default: m.Apresentador })))

const caminhos = {
  copiar: 'M9 9h12v12H9z M15 6V3H3v12h3',
  excluir: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  esquerda: 'M15 5l-7 7 7 7',
  direita: 'M9 5l7 7-7 7',
  desfazer: 'M4 10l6-6M4 10l6 6M4 10h10q7 0 6 9',
  marca: 'M6 13L16 3l5 5-10 10zM6 13l-2 5h7M3 21h15',
  novo: 'M12 4v16M4 12h16',
}

function Icone({ nome }: { nome: keyof typeof caminhos }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9"><path d={caminhos[nome]}/></svg>
}

export default function Editor({ documento }: { documento?: Documento }) {
  const e = useEditor(documento)
  const [midia, abrir] = useState(false)
  const [visual, visualizar] = useState(false)
  const [painel, mostrar] = useState(() => matchMedia('(min-width: 1100px)').matches)
  const [foto, escolher] = useState<{img:HTMLImageElement;n:number;slide:number;html:string}>()
  const lista = useRef<HTMLDivElement>(null)
  const { slides, metadados } = e.aula
  const i = e.indice
  const selecionada = foto?.slide === i && foto.html === slides[i].html ? slides[i].imagens?.[foto.n] : undefined
  useEffect(() => {
    if (foto && !selecionada) escolher(undefined)
  }, [foto, selecionada])
  function fecharFoto() {
    mostrar(false)
    escolher(undefined)
    requestAnimationFrame(()=>foto?.img.focus())
  }
  useEffect(() => {
    lista.current?.children[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [i, e.show])

  return <>
    <main hidden={!!e.show} className={s.editor} data-visual={visual} data-painel={painel} data-imagem={!!selecionada && painel}>
      <div className={s.topo}>
        <Link to={documento ? '/materias/' + documento.materia : '/materias'}>← Biblioteca</Link>
        {documento && <strong>{documento.titulo}</strong>}
        <span role="status">{e.estado}</span>
        <button className={s.baixar} aria-haspopup="dialog" onClick={() => abrir(true)}>+ Mídia</button>
        <button className={s.baixar} aria-expanded={painel} onClick={() => {escolher(undefined); mostrar(!painel || !!selecionada)}}>Personalizar</button>
        <button className={s.baixar} onClick={() => exportar(documento?.titulo ?? 'rascunho', documento?.texto ?? e.texto())}>Exportar .md</button>
        {documento && <Publicar texto={e.texto} documento={documento}/>}
        <Botao title="Apresentar (Ctrl+Enter)" onClick={e.apresentar}>▷ Apresentar</Botao>
      </div>
      <div className={s.abas}>
        <button aria-pressed={!visual} onClick={() => { mostrar(false); visualizar(false) }}>Editar</button>
        <button aria-pressed={visual} onClick={() => { mostrar(false); visualizar(true) }}>Visualizar</button>
      </div>
      <div className={s.paineis}>
        <div className={s.fonte}>
          <div className={s.barra} role="group" aria-label="Formatação">
            <strong>Markdown</strong>
            <button title="Desfazer (Ctrl+Z)" aria-label="Desfazer" disabled={!e.podeDesfazer} onClick={e.desfazer}><Icone nome="desfazer"/></button>
            <button title="Negrito (Ctrl+B)" aria-label="Negrito" onClick={() => e.formatar('**')}><b>B</b></button>
            <button title="Itálico (Ctrl+I)" aria-label="Itálico" onClick={() => e.formatar('*')}><i>I</i></button>
            <button title="Marca-texto" aria-label="Marca-texto" onClick={() => e.formatar('==')}><Icone nome="marca"/></button>
          </div>
          <div className={s.codigo} ref={e.caixa}/>
        </div>
        <div className={s.painel}>
          <div className={s.barra}><strong>Pré-visualização</strong><span>Slide {i+1} de {slides.length}</span></div>
          <div className={s.palco} data-tema={metadados.tema} data-fonte={metadados.fonte}>
            <Previa aoMedir={e.medir} excesso={e.medicao.excesso} slide={slides[i]} editar={(img,n)=>{
              escolher({img,n,slide:i,html:slides[i].html})
              mostrar(true)
            }}/>
          </div>
        </div>
        {painel && (foto && selecionada ?
          <EscalaImagem key={foto.n} img={foto.img} ajuste={selecionada} fechar={fecharFoto}
            gravar={valor=>e.ajustarImagem(foto.n,valor)} desfazer={e.desfazer}/>
          : <Painel editor={e} fechar={() => mostrar(false)}/>)}
      </div>
      {e.erro && <div role="alert">Não foi possível atualizar a prévia. Confira o Markdown.</div>}
      <div className={s.rodape}>
        <div className={s.barra} role="group" aria-label="Organizar slides">
          <strong>Slides ({slides.length})</strong>
          <button title="Mover para a esquerda" aria-label="Mover para a esquerda" disabled={!i} onClick={() => e.agir('anterior')}><Icone nome="esquerda"/></button>
          <button title="Mover para a direita" aria-label="Mover para a direita" disabled={i === slides.length-1} onClick={() => e.agir('proximo')}><Icone nome="direita"/></button>
          <button title="Duplicar slide" aria-label="Duplicar slide" onClick={() => e.agir('duplicar')}><Icone nome="copiar"/></button>
          <button title="Excluir slide" aria-label="Excluir slide" onClick={() => e.agir('excluir')}><Icone nome="excluir"/></button>
          <button className={s.novo} onClick={() => { e.agir('novo'); visualizar(false); if (matchMedia('(max-width: 800px)').matches) mostrar(false) }}><Icone nome="novo"/>Novo slide</button>
        </div>
        <div className={s.lista} ref={lista} data-tema={metadados.tema} data-fonte={metadados.fonte}>
          {slides.map((slide, n) => <button key={n} aria-label={'Slide ' + (n+1)} aria-current={i === n}
            onClick={() => e.selecionar(n)}>
            <Previa mini slide={slide}/><span>{n+1}</span>
          </button>)}
        </div>
      </div>
    </main>
    {midia && <Suspense fallback={<div role="status">Carregando mídia…</div>}>
      <MidiaModal fechar={() => abrir(false)} inserir={(item, fundo) => {
        e.inserir(item, fundo)
        abrir(false)
      }}/>
    </Suspense>}
    {e.show && <Suspense fallback={<p>Carregando apresentação…</p>}><Apresentador aula={e.show} voltar={e.voltar}/></Suspense>}
  </>
}
