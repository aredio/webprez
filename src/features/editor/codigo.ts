import { EditorView, keymap, lineNumbers, highlightActiveLine, placeholder } from '@codemirror/view'
import { history, historyKeymap, defaultKeymap } from '@codemirror/commands'
import { markdown } from '@codemirror/lang-markdown'
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language'
import { formatar } from './operacoes'

export function aplicar(view: EditorView, marca: string) {
  const { from, to } = view.state.selection.main
  view.dispatch({ ...formatar(view.state.doc.toString(), from, to, marca), scrollIntoView: true })
  view.focus()
  return true
}

export function montar(parent: HTMLElement, doc: string, atualizar: (view: EditorView, mudou: boolean, painel: boolean) => void,
  apresentar: (view: EditorView) => boolean) {
  return new EditorView({
    parent, doc,
    extensions: [
      history(), lineNumbers(), highlightActiveLine(), EditorView.lineWrapping,
      markdown(), syntaxHighlighting(defaultHighlightStyle),
      placeholder('Digite ou cole sua aula em Markdown…'),
      EditorView.contentAttributes.of({ 'aria-label': 'Markdown da aula' }),
      keymap.of([
        { key: 'Mod-b', run: v => aplicar(v, '**') },
        { key: 'Mod-i', run: v => aplicar(v, '*') },
        { key: 'Mod-Enter', run: apresentar },
        ...historyKeymap, ...defaultKeymap,
      ]),
      EditorView.updateListener.of(u => {
        if (u.docChanged || u.selectionSet) atualizar(u.view, u.docChanged, u.transactions.some(t => t.isUserEvent('painel')))
      }),
    ],
  })
}
