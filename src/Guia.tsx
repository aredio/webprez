import { useState } from 'react'
import { Aviso, Barra, Botao, Campo, Modal } from './components'
import s from './Guia.module.css'

const temas = ['Claro', 'Escuro', 'Quadro'] as const
type Tema = typeof temas[number]
const secoes = { temas: 'Temas', tipografia: 'Tipografia', tokens: 'Tokens', componentes: 'Componentes' }

function Amostra({ tema }: { tema: Tema }) {
  return (
    <span data-tema={tema} className={s.slide}>
      <span>AULA 01</span>
      <strong>Sistema<br />Solar</strong>
      <svg aria-hidden="true" viewBox="0 0 640 360" fill="none" stroke="currentColor" strokeWidth="2">
        <g transform="translate(478 184) rotate(-38)">
          {[100, 164, 234].map(r => <ellipse key={r} rx={r} ry={r * .42} opacity=".65"/>)}
          <circle r="62" fill="var(--sol)" stroke="none"/>
          <circle cx="-146" cy="31" r="17" fill="currentColor"/>
          <circle cx="93" cy="-34" r="10" fill="currentColor"/>
          <circle cx="-83" cy="-92" r="7" fill="var(--sol)" stroke="none"/>
        </g>
        <path d="M314 92h28m-14-14v28M541 285h22m-11-11v22M398 316h12m-6-6v12M485 40h12m-6-6v12"/>
        <circle cx="584" cy="216" r="4" fill="currentColor"/>
        <circle cx="276" cy="270" r="3" fill="currentColor"/>
      </svg>
    </span>
  )
}

function Componentes() {
  const [texto, definir] = useState('')
  const [aberto, abrir] = useState(false)
  return (
    <div className={s.box}>
      <Campo rotulo="Título da aula" placeholder="Ex. Sistema Solar" value={texto}
        onChange={event => definir(event.target.value)} />
      <Barra nome="Ações de exemplo">
        <Botao onClick={() => abrir(true)}>Abrir modal</Botao>
        <Botao secundario disabled={!texto} onClick={() => definir('')}>Limpar</Botao>
      </Barra>
      <Aviso>Esta é uma demonstração. O título não será salvo.</Aviso>
      {aberto && <Modal titulo="Título da aula" fechar={() => abrir(false)}>
        <p>{texto.trim() || 'Nenhum título informado.'}</p>
      </Modal>}
    </div>
  )
}

export function Guia() {
  const [ampliado, ampliar] = useState<Tema>()
  return <>
    <header><div className={s.wrap}>
      <div className={s.logo}>
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
          <rect x="2" y="10" width="25" height="20" rx="4" fill="currentColor"/>
          <rect x="7" y="4" width="26" height="21" rx="4" fill="var(--acao)" stroke="var(--papel)" strokeWidth="2"/>
          <path fill="var(--papel)" d="M17 10v9l8-4.5z"/>
        </svg>WebPrez
      </div>
      <nav aria-label="Seções">{Object.entries(secoes).map(([id, nome]) =>
        <a key={id} href={'#' + id}>{nome}</a>)}</nav>
    </div></header>
    <main className={s.wrap}>
      <h1>Guia de estilo</h1>
      <p>Temas, fontes e componentes para as aulas do WebPrez.</p>
      <section id="temas">
        <h2>Temas de slide</h2>
        <div className={s.grid}>
          {temas.map(tema => <button key={tema} className={s.card} onClick={() => ampliar(tema)}
            aria-label={'Ampliar tema ' + tema}>
            <Amostra tema={tema} />
            <span>{tema}
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 8V3h5m2 12h5v-5M3 3l5 5m7 7-5-5"/>
              </svg>
            </span>
          </button>)}
        </div>
        {ampliado && <Modal titulo={'Tema ' + ampliado} fechar={() => ampliar(undefined)}>
          <Amostra tema={ampliado}/>
        </Modal>}
      </section>
      <section id="tipografia">
        <h2>Tipografia</h2>
        <div className={s.grid}>
          {['Montserrat', 'Caladea'].map(fonte => <article className={s.box} key={fonte}>
            <strong style={{ fontFamily: fonte }}>Aa</strong>
            <div><h3>{fonte} + Liberation Sans</h3><p>Título em {fonte} e texto em Liberation Sans.</p></div>
          </article>)}
        </div>
      </section>
      <section id="tokens">
        <h2>Tokens de design</h2>
        <div className={s.box}>
          <div className={s.colors}>{['fundo','papel','texto','suave','acao','linha'].map(cor =>
            <span key={cor}><i style={{ background: 'var(--' + cor + ')' }}/>--{cor}</span>)}</div>
          <p>Espaçamento · 4, 8, 12, 16, 24, 32 e 40 px</p>
          <p>Raios · 8 e 16 px</p>
        </div>
      </section>
      <section id="componentes"><h2>Componentes</h2><Componentes /></section>
    </main>
  </>
}
