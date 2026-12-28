import { useEffect, useState } from 'react'
import { Botao, Aviso, Barra } from '../../components'
import { parseMarkdown, type Aula } from '../parser'
import { Apresentador } from './Apresentador'
import s from './demo.module.css'

const exemplo = `---
tema: Escuro
fonte: Montserrat
transicao: none
---
<!-- slide: alinhamento=centro -->
# Sistema Solar

Uma viagem pelos [oito planetas]{cor=destaque}
---
## Os planetas rochosos

- **Mercúrio** é o mais próximo do Sol.
- Vênus tem uma atmosfera muito densa.
- A Terra tem água em ==estado líquido==.
- Marte é conhecido como o *planeta vermelho*.
---
<!-- slide: fundo=#0f3d2e transicao=fade -->
## Os gigantes

**Júpiter e Saturno** são gigantes gasosos.

**Urano e Netuno** são gigantes de gelo.
---
<!-- slide: alinhamento=centro -->
# Para pensar

Em qual planeta um ano dura menos tempo?\n`

const chave = 'webprez.demo'
function recuperar() {
  try { return sessionStorage.getItem(chave) ?? exemplo }
  catch { return exemplo }
}

export default function Demo() {
  const [texto, editar] = useState(recuperar)
  const [aviso, avisar] = useState('')
  const [aula, definir] = useState<Aula | null>(() =>
    /^#slide-\d+$/.test(location.hash) && texto.trim() ? parseMarkdown(texto) : null)

  useEffect(() => {
    const anterior = document.title
    document.title = 'Demonstração · WebPrez'
    return () => { document.title = anterior }
  }, [])

  function apresentar() {
    try {
      const resultado = parseMarkdown(texto)
      sessionStorage.setItem(chave, texto)
      avisar('')
      definir(resultado)
    } catch {
      avisar('Não foi possível preparar a aula. Confira o Markdown e o armazenamento da aba.')
    }
  }

  if (aula) return <Apresentador aula={aula} voltar={() => {
    history.replaceState(history.state, '', location.pathname)
    definir(null)
  }} />

  return <main className={s.demo}>
    <div className={s.brand}>WebPrez</div>
    <h1>Apresentar uma aula</h1>
    <p>Cole seu Markdown ou experimente a aula abaixo. Separe os slides com <code>---</code> em uma linha própria.</p>
    <label htmlFor="aula">Markdown da aula</label>
    <textarea id="aula" spellCheck={false} value={texto} onChange={event => editar(event.target.value)} />
    <Barra nome="Aula">
      <Botao disabled={!texto.trim()} onClick={apresentar}>Apresentar</Botao>
      <Botao secundario onClick={() => {
        if (!texto.trim() || texto === exemplo || confirm('Substituir o texto pela aula de exemplo?')) editar(exemplo)
      }}>Usar exemplo</Botao>
    </Barra>
    {aviso || !texto.trim() ? <Aviso>{aviso || 'Digite algum conteúdo para começar.'}</Aviso> :
      <p>Ao apresentar, o texto fica salvo na sessão desta aba.</p>}
    <p>Setas, espaço ou passador para navegar · O para visão geral · B para tela preta · F para tela cheia</p>
  </main>
}
