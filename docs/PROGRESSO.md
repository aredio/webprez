# Progresso

## Fase 1 — Base
- React, TypeScript strict, Vite, Router, ESLint e Vitest. Guia público em /estilo.
- Temas Claro, Escuro e Quadro. Fontes locais Montserrat, Caladea e Liberation Sans.

## Fase 2 — Markdown e apresentação
- parseMarkdown em src/features/parser retorna metadados e slides com HTML sanitizado.
- /demo usa sessionStorage. Reveal.js em 1280×720, contador e aviso de excesso.
- Setas, espaço, passador, toque, Home/End, O (visão geral), B (preto), F (tela cheia).

## Fase 3 — Editor
- /editor com CodeMirror, prévia, miniaturas sincronizadas e abas até 800 px.
- Novo slide, duplicar, mover, excluir, formatar, desfazer e Ctrl+Enter para apresentar.

## Fase 4 — Biblioteca
- A raiz abre /materias. Auth protege biblioteca, /editor e /demo. Configuração em docs/SUPABASE.md.
- Matérias, aulas numeradas, busca, duplicação, reordenação, exclusão e arquivos .md.
- /materias/:materia/aula/:numero/:slide sincroniza posição, salvamento e conflitos.

## Fase 5 — Personalização
- Painel Personalizar grava tema, fonte e transição no frontmatter e diretivas por slide.
- Fundo, cor, alinhamento, transição e escurecimento de 0 a 100. Paleta para seleção.

## Fase 6 — Mídia
- Configuração do Storage privado e chaves em docs/MIDIA.md. Upload até 1920 px.
- Pixabay com filtro seguro, cache de 24 h e cópia ao Storage. KLIPY direto com RLS e créditos.
- @video carrega na apresentação do slide e recebe pausa ao sair.

## Fase 7 — Publicação
- Migração e configuração em docs/PUBLICACAO.md. Publicar cria uma cópia da versão salva.
- Atualizar mantém o link. Despublicar o revoga. QR local e cópia do link no editor.
- /a/:token/:slide em modo de leitura sem login. RPC por token, noindex e mídia autorizada pela cópia.
- PostgreSQL e PostgREST locais, WebKit a 375 px, Storage simulado. Teste em scripts/publicacoes.mjs.

## Correções da revisão
- 004 valida o dono e autoriza mídias exibidas por caminho exato. Atualizar cópias antigas após revisar o rascunho.
- Conflitos preservam cópia para comparar, restaurar ou exportar. Sincronização limpa e recuperação verificadas em duas janelas WebKit.
- Cabeçalho sem quebra final, itálico com negrito, contraste AA, paginação e 005 com numeração atômica por matéria.
- Lint, 60 testes e build locais. Seis criações simultâneas via PostgREST. Falta aplicar migrações e validar no ambiente hospedado.
