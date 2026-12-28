import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './styles/base.css'
const Guia = lazy(() => import('./Guia').then(m => ({default:m.Guia})))
const Aluno = lazy(() => import('./features/publish/Aluno'))
const Area = lazy(() => import('./features/library/Area'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        {['/materias', '/materias/:materia', '/materias/:materia/aula/:numero/:slide', '/editor', '/demo'].map(path =>
          <Route key={path} path={path} element={<Suspense fallback={<p>Carregando…</p>}>
            <Area caminho={path} />
          </Suspense>}/>
        )}
        <Route path="/a/:token/:slide?" element={<Suspense fallback={<p>Carregando aula…</p>}><Aluno/></Suspense>} />
        <Route path="/estilo" element={<Suspense fallback={<p>Carregando…</p>}><Guia /></Suspense>} />
        <Route path="/" element={<Navigate replace to="/materias" />} />
        <Route path="*" element={<a href="/estilo">Página não encontrada. Ir ao guia de estilo</a>} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
