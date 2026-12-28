import { useLayoutEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import s from './ui.module.css'

export function Botao({ secundario, ...props }: ComponentProps<'button'> & { secundario?: boolean }) {
  return <button type="button" className={secundario ? s.secondary : s.primary} {...props} />
}

export function Campo({ rotulo, ...props }: ComponentProps<'input'> & { rotulo: string }) {
  return <label className={s.field}>{rotulo}<input {...props} /></label>
}

export function Aviso({ children }: { children: ReactNode }) {
  return <div className={s.notice} role="status">{children}</div>
}

export function Barra({ nome, children }: { nome: string; children: ReactNode }) {
  return <div className={s.bar} role="group" aria-label={nome}>{children}</div>
}

export function Modal({ titulo, fechar, children }: {
  titulo: string; fechar: () => void; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={fechar} className={s.modal}>
      <h2 id={id}>{titulo}</h2>
      {children}
      <Botao onClick={fechar}>Fechar</Botao>
    </dialog>
  )
}
