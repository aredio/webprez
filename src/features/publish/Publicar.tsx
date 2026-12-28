import { midiasPublicadas } from '../parser'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Aviso, Barra, Botao, Modal } from '../../components'
import { db } from '../../lib/supabase'
import type { Documento } from '../library/Abrir'
import { matrizQr } from './qr'
import s from './publicar.module.css'

type Estado = { token: string | null; versao: string | null }

function LinkPublico({ token }: { token: string }) {
  const url = location.origin + '/a/' + token + '/1'
  const campo = useRef<HTMLInputElement>(null)
  const [aviso, informar] = useState('')
  const [ampliado, ampliar] = useState(false)
  const matriz = useMemo(() => matrizQr(url), [url])
  async function copiar() {
    try {
      await navigator.clipboard.writeText(url)
      informar('Link copiado.')
    } catch {
      campo.current?.focus()
      campo.current?.select()
      informar('Link selecionado. Use a opção de copiar do dispositivo.')
    }
  }
  return <div className={s.link}>
    <label>Link do aluno<input ref={campo} readOnly value={url} onFocus={e => e.target.select()}/></label>
    <Barra nome="Compartilhar aula">
      <Botao onClick={copiar}>Copiar link</Botao>
      <a href={url} target="_blank" rel="noreferrer">Abrir como aluno</a>
    </Barra>
    <span role="status">{aviso}</span>
    {matriz ? <button className={s.qr} aria-expanded={ampliado} onClick={() => ampliar(!ampliado)}>
      <svg viewBox="-4 -4 57 57" shapeRendering="crispEdges" role="img" aria-label="QR code da aula">
        <path fill="currentColor" d={matriz.map((linha,y) =>
          linha.map((pixel,x) => pixel ? 'M' + x + ' ' + y + 'h1v1h-1z' : '').join('')).join('')}/>
      </svg>
      {ampliado ? 'Reduzir QR code' : 'Ampliar QR code'}
    </button> : <Aviso>O endereço é longo demais para o QR code. Use o link.</Aviso>}
  </div>
}

export function Publicar({ documento, texto }: { documento: Documento; texto: () => string }) {
  const [aberto, abrir] = useState(false)
  const [estado, definir] = useState<Estado>()
  const [erro, avisar] = useState('')
  const [ocupado, esperar] = useState(false)
  const [mensagem, informar] = useState('')
  const [consulta, consultar] = useState(0)
  const versao = documento.versaoSalva()

  useEffect(() => {
    let ativo = true
    db().rpc('gerir_publicacao', {p_aula:documento.id,p_acao:'consultar'}).then(({data,error}) => {
      if (!ativo) return
      if (error) avisar('Não foi possível consultar a publicação.')
      else definir(data)
    })
    return () => { ativo = false }
  }, [documento.id, consulta])

  async function executar(acao: 'publicar' | 'atualizar' | 'despublicar') {
    if (acao === 'despublicar' && !confirm('Despublicar a aula? O link e o QR code atuais deixarão de funcionar.')) return
    esperar(true)
    informar('')
    try {
      const {data,error} = await db().rpc('gerir_publicacao', {
        p_midias: acao === 'despublicar' ? [] : midiasPublicadas(texto()),
        p_acao:acao, p_aula:documento.id, p_token:estado?.token, p_versao:documento.versaoSalva(),
      })
      if (error) throw error
      definir(data)
      informar(acao === 'despublicar' ? 'Aula despublicada. Link revogado.' :
        acao === 'publicar' ? 'Aula publicada.' : 'Publicação atualizada. O link continua o mesmo.')
    } catch {
      avisar('Não foi possível confirmar a operação. Confira a conexão e a versão salva da aula.')
    } finally { esperar(false) }
  }

  return <>
    <button type="button" className={s.abrir} aria-haspopup="dialog" onClick={() => {
      informar('')
      abrir(true)
      definir(undefined)
      avisar('')
      consultar(n => n+1)
    }}>{estado?.token ? 'Publicação' : 'Publicar'}</button>
    {aberto && <Modal titulo={estado?.token ? 'Aula publicada' : 'Publicar aula'} fechar={() => abrir(false)}>
      <div className={s.painel}>
        {erro ? <Aviso>{erro} <button onClick={() => {
          definir(undefined); avisar(''); consultar(n => n+1)
        }}>Consultar novamente</button></Aviso> : !estado ? <Aviso>Consultando publicação…</Aviso> : <>
          <div>Qualquer pessoa com o link poderá ver a cópia publicada sem entrar. Edições posteriores ficam privadas até você atualizar a publicação.</div>
          {!versao && <Aviso>Aguarde o salvamento ou resolva o conflito antes de publicar.</Aviso>}
          <Barra nome="Publicação">
            {estado.token ? <>
              <Botao disabled={ocupado || !versao || versao === estado.versao} onClick={() => executar('atualizar')}>Atualizar publicação</Botao>
              <Botao secundario disabled={ocupado} onClick={() => executar('despublicar')}>Despublicar</Botao>
            </> : <Botao disabled={ocupado || !versao} onClick={() => executar('publicar')}>Publicar</Botao>}
          </Barra>
          <span role="status">{ocupado ? 'Processando…' : mensagem}</span>
          {estado.token && <LinkPublico key={estado.token} token={estado.token}/>}
        </>}
      </div>
    </Modal>}
  </>
}
