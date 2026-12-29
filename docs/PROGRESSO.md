# Progresso

## Fase 1 — Base
- React, TypeScript strict, Vite, Router, ESLint e Vitest. Configuração em [CONFIGURAR.md](CONFIGURAR.md). Guia público em /estilo.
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
- @video pausa ao sair. Imagens e GIFs aceitam escala de 10 a 200% e alinhamento. Clique ou Enter na prévia abre o painel. Sem atributos, o modo é Ajustar.

## Fase 7 — Publicação
- Migração e configuração em docs/PUBLICACAO.md. Publicar cria uma cópia da versão salva.
- Atualizar mantém o link. Despublicar o revoga. QR local e cópia do link no editor.
- /a/:token/:slide em modo de leitura sem login. RPC por token, noindex e mídia autorizada pela cópia.
- PostgreSQL e PostgREST locais, WebKit a 375 px, Storage simulado. Teste em scripts/publicacoes.mjs.

## Correções da revisão
- 004 valida o dono e autoriza mídias exibidas por caminho exato. Atualizar cópias antigas após revisar o rascunho.
- Editor, biblioteca, exportação e duplicação consultam o mesmo estado por aula. A confirmação libera a edição se não houver conflito. Falhas indicam tentativa automática ou manual.
- Cabeçalho sem quebra final, itálico com negrito, contraste AA, paginação e 005 com numeração atômica por matéria.
- Manual validado pelo parser. Fonte por slide automática (60–100%) ou manual (fonte-tamanho=50% a 200%), com aviso de excesso. Lint, 130 testes e build. WebKit local com API simulada, editor, miniaturas, desfazer, apresentação, aluno a 375 px e PDF 16:9. Migração 006 testada em PostgreSQL sem grants automáticos. Falta validar no ambiente hospedado.
