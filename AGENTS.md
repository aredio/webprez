# AGENTS.md — Apresentador de aulas em Markdown

## Produto
Site de uso pessoal de um professor. O Markdown de cada aula é a fonte única e vira slides 16:9.
Hierarquia: Matéria > Aula numerada > Slides. Aulas nascem privadas.
Alunos NÃO têm login: acessam aulas publicadas por link não listado, somente leitura.

## Stack
- React + TypeScript (strict) + Vite + React Router
- reveal.js (apresentação) com parser próprio de Markdown (unified/remark + rehype-sanitize)
- CodeMirror 6 (editor)
- Supabase (Auth, Postgres, Storage, RLS)
- Vercel (hospedagem e funções em /api)
- CSS Modules + variáveis CSS. Vitest para testes.
Não adicione dependências fora desta lista sem justificar e pedir aprovação.

## Estrutura
src/features/{parser,presenter,editor,library,media,publish}
src/components (UI compartilhada) | src/styles (tokens e temas) | src/lib (clientes)
api/ (funções serverless) | supabase/migrations | docs/PROGRESSO.md

## Sintaxe Markdown do projeto
- Frontmatter opcional, só no topo do documento: tema, fonte, transicao
- `---` em linha própria separa slides (ignorar dentro de blocos de código)
- `<!-- slide: fundo=#0f3d2e transicao=fade alinhamento=centro -->`
- `**negrito**`, `*itálico*`, `==marca-texto==`, `[texto]{cor=destaque}`
- `![alt](url)` imagem ou GIF | `@video(url)` YouTube ou Vimeo

## Interface
- Textos em português do Brasil.
- Visual limpo e sóbrio; o conteúdo é o protagonista. Controles discretos.
- Slide em 1280x720 lógicos, escalado para qualquer tela.
- Tokens para cor, espaço, raio e tipografia; nada de cores soltas em componentes.
- Contraste AA, foco visível, tudo acessível por teclado.
- Todo fluxo tem estados de carregando, vazio e erro. Exclusões pedem confirmação.

## Desempenho
- Editor, busca de mídia e área logada carregam sob demanda.
- A tela do aluno não baixa código do editor.
- Pré-visualização com debounce; trocar de slide deve ser instantâneo.

## Segurança
- Nunca renderizar HTML bruto do Markdown; sanitizar a saída.
- Aceitar embeds apenas de domínios permitidos.
- Chaves ficam no servidor, exceto quando o provedor exigir chamada pelo cliente; nesse caso, só para o dono autenticado. A do KLIPY é a única exceção.
- Manter .env.example sem segredos.
- RLS em todas as tabelas. Nunca usar service_role no cliente.

## Forma de trabalhar
- Faça somente a fase pedida. Não refatore o que está fora do escopo.
- Leia docs/PROGRESSO.md e apenas os arquivos necessários.
- Alterações pequenas e coesas; componentes com uma responsabilidade.
- Se faltar uma decisão que mude a arquitetura, pergunte antes.
- Para APIs externas, consulte a documentação oficial; não invente endpoints.

## Definição de pronto
1. `npm run lint`, `npm run test` e `npm run build` sem erros.
2. Critérios de aceite da fase verificados.
3. docs/PROGRESSO.md atualizado (máximo de 40 linhas no total).
4. Resposta final curta: o que mudou, como testar, pendências. Não cole arquivos inteiros.
