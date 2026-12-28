export function exportar(titulo: string, texto: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/markdown;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = titulo.replace(/[\\/:*?"<>|]/g, '_') + '.md'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
