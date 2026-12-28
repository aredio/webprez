# WebPrez no ar, do Supabase ao celular

Marque cada caixa depois de conferir o resultado. Se uma etapa já estiver pronta, apenas verifique. Use o terminal na raiz do WebPrez, onde estão `package.json` e `api/`. Nos exemplos, troque os marcadores entre sinais de menor e maior pelo dado indicado, removendo os sinais. Os comandos são para Bash.

**Ponto de partida desta cópia** — O `.env.local` passou na conferência de formato das quatro variáveis e está fora do Git. Isso não comprova que as chaves funcionam ou pertencem ao mesmo projeto. Há um remoto GitHub chamado `origin` e a branch `main` já acompanha `origin/main`. A migração 006 ainda precisa entrar no commit. O estado dos painéis não foi verificado.

Nunca cole credenciais em commits, capturas de tela, mensagens ou consultas SQL salvas. Use o arquivo local ignorado e os campos privados dos painéis. Não envie o conteúdo do arquivo inteiro à Vercel.

## A. Supabase

- [ ] **A1. Identificar e vincular o projeto.** Abra o [painel](https://supabase.com/dashboard), escolha o projeto e procure **Project Settings → General → Project ID**. Confira se corresponde à parte antes de `.supabase.co` na URL do arquivo local. Use o identificador, sem o domínio. Com nvm instalado, execute uma linha por vez.

```bash
git rev-parse --show-toplevel
nvm install 22
nvm use 22
node --version
npx supabase login
test -f supabase/config.toml || npx supabase init
npx supabase link --project-ref '<PROJECT_REF>'
```

**Espere** ver a raiz correta, Node 22 e a confirmação do vínculo. Autorize o login no navegador. Se a CLI solicitar a senha do banco, use o prompt privado. **Se falhar**, confira a conta, o projeto e se o banco está ativo. A senha do banco é diferente da senha do professor. Se faltar nvm, instale [Node.js 22](https://nodejs.org/en/download) e pule os dois comandos nvm. A [CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) roda por npx. Este roteiro usa banco hospedado.

- [ ] **A2. Descobrir o que já foi aplicado.** Antes de modificar o banco, consulte o histórico e simule o envio.

```bash
npx supabase migration list --linked
npx supabase db push --linked --dry-run
```

No painel, abra **SQL Editor → New query**, cole a consulta abaixo e clique em **Run**. Ela só lê a estrutura.

```sql
select
  to_regclass('public.subjects') as materias,
  to_regclass('public.lessons') as aulas,
  to_regclass('privado.professor') as professor,
  to_regclass('public.klipy_keys') as klipy,
  to_regclass('public.pixabay_cache') as cache,
  to_regclass('privado.publicacoes') as publicacoes,
  to_regprocedure('public.gerir_publicacao(uuid,text,timestamptz,text,text[])') as gestao,
  to_regprocedure('privado.numerar_aula()') as numeracao;
```

**Interprete o resultado** comparando as colunas Local e Remote da CLI com [os arquivos SQL](../supabase/migrations). As versões começam por `20261227` e terminam em `0001` a `0006`.

| Final | O que a migração prepara |
| --- | --- |
| 001 | Professor único, matérias, aulas, políticas e reordenação |
| 002 | Bucket privado, chave KLIPY e cache Pixabay |
| 003 | Cópias publicadas e leitura por token |
| 004 | Lista de mídias autorizadas e nova assinatura de gestão |
| 005 | Numeração automática por matéria |
| 006 | Privilégios mínimos da Data API |

**Se Remote estiver vazio e todas as colunas SQL forem nulas**, é compatível com projeto novo. Se o histórico estiver completo, pule o envio. Se houver objetos sem migração correspondente, versões só no remoto ou lacunas, pare. Pode ter havido SQL manual. Confira o projeto e compare o esquema completo com cada arquivo antes de [reconciliar o histórico](https://supabase.com/docs/reference/cli/supabase-migration-repair). A presença de uma tabela isolada não prova que a migração inteira rodou. Não use `db reset`, não apague tabelas e não marque versões como aplicadas por tentativa.

- [ ] **A3. Aplicar somente as pendentes, inclusive 006.** Se já houver dados importantes, confira o backup antes de prosseguir. Execute o primeiro comando somente quando a simulação listar exatamente as versões que faltam no projeto certo. Leia a confirmação antes de aceitar.

```bash
npx supabase db push --linked
npx supabase migration list --linked
npx supabase db push --linked --dry-run
```

**Espere** as seis versões alinhadas e nenhuma pendente. **Se falhar**, anote a versão e o erro sem credenciais e volte a A2. Se aparecer `already exists`, não repita o envio às cegas. Veja o [fluxo oficial de migrações](https://supabase.com/docs/guides/deployment/database-migrations). Se havia publicações anteriores à 004, revise os rascunhos antes de atualizar as cópias para liberar as imagens privadas.

- [ ] **A4. Conferir Data API e RLS.** Em **Project Settings → Data API** ou **Integrations → Data API**, mantenha a API ativa e `public` nos esquemas expostos. Deixe `privado` fora. Pode manter **Automatically expose new tables** desligado. No SQL Editor, execute esta verificação após a 006.

```sql
select c.relname, c.relrowsecurity as rls,
  has_any_column_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,REFERENCES')
  or has_table_privilege('anon', c.oid, 'DELETE,TRUNCATE,TRIGGER') as acesso_anon
from pg_class c
where c.relnamespace = 'public'::regnamespace
  and c.relname in ('subjects','lessons','klipy_keys','pixabay_cache');

select has_function_privilege('anon','public.ler_publicacao(text,text)','EXECUTE') as leitura,
       has_column_privilege('authenticated','public.lessons','numero','INSERT') as numero_manual;
```

**Espere** quatro linhas com `rls=true` e `acesso_anon=false`, depois `leitura=true` e `numero_manual=false`. **Se divergir**, confira a 006 e os [privilégios da Data API](https://supabase.com/docs/guides/api/securing-your-api). Não libere tabelas para `anon` nem desligue a RLS.

- [ ] **A5. Fechar cadastros e conferir o professor.** Em **Authentication → Sign In / Providers**, habilite **Email** com senha. Em **User Signups**, desative **Allow new users to sign up** e login anônimo. Desative provedores não usados e salve. Em **Authentication → Users**, procure a conta do professor. Se faltar, use **Add user → Create new user**, informe e-mail e senha e marque **Auto Confirm User**. Copie o **User UID**.

**Espere** uma conta confirmada. O aluno usa o link público sem conta. **Se houver outras contas**, confira se está no projeto correto antes de mexer nelas. Não exclua usuários com dados. Se o e-mail já existir, reutilize o UID. Veja [configuração de Auth](https://supabase.com/docs/guides/auth/general-configuration).

- [ ] **A6. Configurar URLs provisórias.** Em **Authentication → URL Configuration**, se ainda não houver domínio de produção válido, use `http://localhost:5173` em **Site URL**. Em **Redirect URLs → Add URL**, adicione `http://localhost:5173/` e salve. Preserve um domínio de produção existente.

**Espere** ver as URLs após recarregar o painel. **Se a porta estiver ocupada**, use a porta escolhida em C também aqui. O login por senha não exige criar uma rota de callback.

- [ ] **A7. Conferir Storage.** Abra **Storage → Buckets → aulas**. Confira **Public bucket** desligado, limite de 10 MiB e tipos `image/jpeg`, `image/png` e `image/webp`. Em **Storage → Policies**, procure `ler_midia` e `inserir_midia`.

**Espere** um [bucket privado](https://supabase.com/docs/guides/storage/buckets/fundamentals) criado pela 002. **Se faltar**, volte a A2. Não crie um bucket público para contornar erros. Faça uploads pelo editor para registrar o dono correto.

- [ ] **A8. Registrar o dono.** Em **SQL Editor → New query**, rode primeiro o `select` sozinho.

```sql
select id from privado.professor;
```

Se o único ID for o de A5, pule a inserção. Se não houver linhas, substitua o marcador pelo UID e execute.

```sql
insert into privado.professor (id)
values ('<UID_DO_PROFESSOR>'::uuid)
on conflict (id) do nothing;

select id from privado.professor;
```

**Espere** exatamente o UID do professor. **Se o ID for outro**, pare e confira projeto e conta. Não substitua o dono nem apague a linha. Se aparecer erro de chave estrangeira, confira o UID em **Authentication → Users**.

## B. Pixabay e KLIPY

- [ ] **B1. Conferir Pixabay.** Entre no [Pixabay](https://pixabay.com/api/docs/) e localize a credencial da conta na documentação da API. Confira em privado a variável `PIXABAY_API_KEY` do `.env.local`. Não adicione `VITE_` ao nome.

**Espere** resultados em Imagens no teste C. **Se falhar**, confira a conta, espaços acidentais e a variável no servidor. Reinicie o Vite depois de alterar o arquivo.

- [ ] **B2. Configurar KLIPY.** No [Partner Panel](https://partner.klipy.com/), abra **API Keys** e crie ou selecione a aplicação. Mantenha anúncios desativados. Veja o [guia de acesso de produção](https://docs.klipy.com/getting-started). No Supabase, abra **Table Editor → public → klipy_keys**. Se o UID de A5 já existir, edite apenas se precisar trocar a chave. Caso contrário, use **Insert → Insert row**, informe o UID em `owner_id` e a chave em `app_key`, e salve. Não coloque KLIPY no Git, Vite ou Vercel.

Para conferir sem retornar a chave, rode no SQL Editor.

```sql
select exists (
  select 1 from public.klipy_keys k
  join privado.professor p on p.id = k.owner_id
  where length(btrim(k.app_key)) > 0
) as klipy_configurado;
```

**Espere** `true`. Isso verifica o vínculo, não a validade no provedor. **Se falhar**, confira A8 e o UID. Se houver duplicidade, edite a linha existente. A requisição sai do navegador do professor após o login. O professor consegue inspecioná-la, portanto não compartilhe capturas de rede.

## C. Teste local

- [ ] **C1. Preparar e validar.** Na raiz, confirme que as quatro variáveis de [CONFIGURAR.md](CONFIGURAR.md) correspondem ao projeto. Use [Publishable e Secret](https://supabase.com/docs/guides/getting-started/api-keys) em vez das antigas chaves `anon` e `service_role`. Execute na ordem.

```bash
nvm use 22
npm ci
npm run lint
npm run test
npm run build
node scripts/sem-sessao.mjs
```

**Espere** comandos sem erro, pasta `dist` e acesso negado para `subjects` e `lessons` com código `42501`. **Se falhar**, pare no primeiro erro. Confira a versão do Node e o `package-lock.json`. Para erro de API, confira URL sem barra final, chave publicável e A4. Não prossiga se o teste mostrar acesso anônimo às tabelas.

- [ ] **C2. Iniciar o site e as funções.**

```bash
npm run dev -- --port 5173 --strictPort
```

Abra [a biblioteca local](http://localhost:5173/materias). O plugin de [vite.config.ts](../vite.config.ts) atende `/api/pixabay` e `/api/midia-publicada`. Deixe o terminal aberto. Em outro terminal, sem sessão, execute.

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/api/pixabay
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/api/midia-publicada
```

**Espere** 401 e 404, respectivamente, pois faltam sessão e token. **Se aparecer 200 com HTML**, confira se usou `npm run dev` na raiz. `npm run preview` não carrega essas funções. Se a porta estiver ocupada, libere-a ou use outra e ajuste A6.

- [ ] **C3. Fazer um ensaio.** Entre, crie uma matéria e uma aula de teste. Digite um título, espere **Salvo no Supabase** e recarregue. Use **+ Mídia** para inserir uma foto do Pixabay, um GIF e uma imagem própria. Ao terminar, use Ctrl+C no terminal do Vite.

**Espere** o texto e as mídias após nova abertura. **Se falhar**, consulte H3 antes de publicar. O banco é o hospedado, portanto use apenas material de teste.

## D. GitHub privado

- [ ] **D1. Verificar o remoto existente.** Na raiz, execute os comandos abaixo. Eles não mostram o endereço de autenticação.

```bash
git remote
git status -sb
git check-ignore -v .env.local
git ls-files -- .env.local
git log --all --format=%h -- .env.local
```

**Espere** `origin`, branch `main`, uma regra de exclusão e nenhuma saída nos dois últimos comandos. No GitHub, abra **Your repositories → WebPrez** ou o nome usado para o projeto. Se tiver GitHub CLI autenticada, `gh repo view --json nameWithOwner,visibility` identifica o destino. Confirme o selo **Private**. Se for público e o repositório for seu, abra **Settings → General → Danger Zone → Change repository visibility → Make private** e leia os efeitos antes de confirmar.

**Se o arquivo aparecer no índice ou histórico**, pare. Remova-o do índice com `git rm --cached -- .env.local` se rastreado, confirme que está ignorado e rotacione segredos expostos. Não envie histórico com credenciais. Tornar privado não desfaz exposição prévia.

- [ ] **D2. Criar somente se não houver destino.** Em [GitHub → New repository](https://github.com/new), selecione a conta pessoal, nome `webprez`, **Private** e **Create repository**, sem README, licença ou .gitignore iniciais. Somente se `origin` não existir, vincule-o.

```bash
git remote add origin https://github.com/<USUARIO>/webprez.git
```

**Espere** um único `origin`. **Se ele já existir**, não o substitua. Confirme o destino com D1. Veja o [guia do GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).

- [ ] **D3. Revisar e enviar.** Esta cópia já tem o código base em Git. Inclua explicitamente a 006 e os arquivos de documentação e verificação associados. Não adicione arquivos temporários da CLI.

```bash
git status --short
git add -- docs/CONFIGURAR.md docs/PASSO_A_PASSO.md docs/PROGRESSO.md scripts/publicacoes.mjs supabase/migrations/202612270006_privilegios_data_api.sql
git diff --cached --name-only
git diff --cached --check
```

Confira a lista. Não inclua `.env.local`, `supabase/.temp`, `node_modules` ou `dist`. Se algo indevido estiver preparado, use `git restore --staged -- <CAMINHO>`. Depois de revisar, execute você mesmo.

```bash
git commit -m "Documenta implantação e aplica privilégios mínimos da Data API"
git push -u origin main
```

**Espere** no GitHub o último commit, `package.json`, `package-lock.json`, `api/`, `vercel.json` e as seis migrações. **Se falhar**, autentique-se pelo navegador ou `gh auth login`. Se o remoto estiver adiantado, faça `git fetch origin` e compare com `git log --oneline --left-right main...origin/main`. Resolva a divergência antes de prosseguir, sem forçar o envio.

## E. Vercel

- [ ] **E1. Criar conta e importar.** Abra [Vercel Sign Up](https://vercel.com/signup) → **Continue with GitHub**. Autorize a conta que controla o repositório. No painel, selecione o espaço pessoal → **Add New → Project → Import Git Repository**. Selecione o repositório privado e clique em **Import**.

**Espere** a tela de configuração do projeto. **Se não aparecer**, em **Configure GitHub App** autorize a Vercel apenas para esse repositório e confirme o proprietário selecionado. Não abra o código ao público. Consulte a [importação oficial](https://vercel.com/docs/getting-started-with-vercel/import).

- [ ] **E2. Conferir a compilação.** Expanda **Build and Output Settings** e use os valores abaixo. Se a detecção acertar, mantenha os padrões.

| Campo | Valor |
| --- | --- |
| Project Name | `webprez` ou outro nome disponível |
| Framework Preset | Vite |
| Root Directory | `./`, onde ficam `package.json` e `api/` |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Production Branch | `main` |
| Node.js Version | `22.x`, a mesma de C |

**Espere** o preset [Vite](https://vercel.com/docs/frameworks/frontend/vite) e as [funções Node](https://vercel.com/docs/functions/runtimes/node-js) detectados. **Se a versão não aparecer nessa tela**, ajuste em **Settings → Build and Deployment → Node.js Version** após a criação e faça **Redeploy**. O `.nvmrc` local aponta para Node 20.20.2. Para produção, a recomendação aqui é [Node 22.x suportado pela Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Confira a branch em **Settings → Environments → Production**. Não selecione `src` ou `dist` como raiz.

- [ ] **E3. Cadastrar as variáveis por ambiente.** Em **Environment Variables**, adicione cada nome abaixo e preencha o valor correspondente em privado. Use a URL e as duas chaves do mesmo projeto Supabase. Não inclua aspas, nomes ou quebras de linha no campo do valor.

| Nome | Production | Preview | Development |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | URL pública do projeto | URL de teste | `.env.local` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publicável do projeto | Publicável de teste | `.env.local` |
| `PIXABAY_API_KEY` | Secreta, só no servidor | Chave de teste | `.env.local` |
| `SUPABASE_SECRET_KEY` | Secreta, só no servidor | Secreta do projeto de teste | `.env.local` |

Selecione **Production** para os valores reais. Marque os dois segredos como **Sensitive** quando disponível. Sem projeto de teste, deixe **Preview** sem variáveis e não use prévias para validar login. **Development** pode ficar vazio no painel com o fluxo local deste guia. Não inclua KLIPY, senha do banco, credenciais do professor ou JWT de teste.

**Espere** quatro nomes em Production. **Se a importação não permitir limitar ambientes**, crie o projeto sem segredos, configure tudo em **Settings → Environment Variables** e faça novo deploy antes de usar o site. Confira os escopos na [documentação da Vercel](https://vercel.com/docs/environment-variables). Alterações só chegam a novos deploys.

- [ ] **E4. Primeiro deploy.** Clique em **Deploy**. Aguarde **Ready** e abra **Go to Dashboard → Deployments**. Se precisou mudar Node ou variáveis, use **⋯ → Redeploy** no commit de `main`. Em **Settings → Domains**, copie a URL HTTPS estável atribuída à produção. Não use o endereço temporário de um commit.

**Espere** a tela de login em `https://<DOMINIO_FINAL>/materias`. **Se falhar**, abra **Build Logs** no deployment, confira o primeiro erro e veja H3. Em **Settings → Deployment Protection**, verifique se a produção aceita visitas sem conta Vercel. Mantenha prévias protegidas. O acesso do professor continua protegido pelo Supabase. Consulte [Deployment Protection](https://vercel.com/docs/deployment-protection).

## F. Voltar ao Supabase

- [ ] **F1. Ajustar o domínio.** Em **Authentication → URL Configuration**, troque **Site URL** para `https://<DOMINIO_FINAL>`. Em **Redirect URLs**, adicione `https://<DOMINIO_FINAL>/`. Mantenha `http://localhost:5173/` se continuar testando localmente. Clique em **Save changes**.

**Espere** o domínio estável, com HTTPS, sem `/materias` em Site URL. **Se falhar**, copie novamente o domínio de produção, remova espaços e confira o protocolo. Evite curingas para prévias. Repita esta etapa se mudar de domínio. Veja [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).

## G. Teste publicado

Use conteúdo descartável. Os links não listados podem ser repassados por qualquer pessoa que os receba.

- [ ] **G1. Login e recarga.** Abra `https://<DOMINIO_FINAL>/materias` digitando o endereço diretamente. Entre com o professor, crie uma aula, espere a confirmação de salvamento, volte a `/materias` e pressione F5. **Espere** a biblioteca com a matéria intacta. **Se falhar**, confira A5, A8 e o rewrite em H3.
- [ ] **G2. Imagens.** No editor, escolha **+ Mídia → Imagens**, busque “floresta” e insira uma foto. **Espere** a imagem e o crédito após recarregar. **Se falhar**, confira `PIXABAY_API_KEY` em Production e os logs de `/api/pixabay`. Se a busca expirou, refaça-a.
- [ ] **G3. GIFs.** Em **+ Mídia → GIFs**, procure “aplausos” e insira um resultado. **Espere** animação e identificação do KLIPY. **Se falhar**, confira B2, bloqueadores do navegador, limite do plano e anúncios desativados. A busca é direta do navegador.
- [ ] **G4. Upload.** Escolha **Imagem própria**, envie um JPG pequeno e salve. Confira em **Storage → aulas** a pasta do UID e reabra a aula. **Espere** a foto visível. **Se falhar**, confira tipo, tamanho e políticas de A7. O arquivo final deve caber em 10 MiB.
- [ ] **G5. Aluno sem login.** Acrescente um segundo slide, aguarde o salvamento, clique em **Publicar**, confirme e use **Copiar link**. Abra o link em janela anônima. Avance ao slide 2 e recarregue. **Espere** o slide 2 e mídias em modo de leitura. Na mesma janela, `/materias` deve pedir login. **Se falhar**, confira o domínio, proteção da Vercel e H3.
- [ ] **G6. Celular e revogação.** No celular sem sessão, de preferência em dados móveis, leia o QR ou abra o mesmo link. Alterne os slides por toque. Altere o rascunho no computador e recarregue o celular. **Espere** a cópia anterior até clicar em **Atualizar publicação**. Depois de validar a atualização, clique em **Despublicar** e abra o link de novo. Deve ficar indisponível. **Se falhar**, confira se o link pertence à aula certa e abra uma janela privada nova. Uma tela já carregada pode conservar o conteúdo.

## H. Manutenção

- [ ] **H1. Atualizar o site.** Antes de enviar alterações, confira `git status --short`. Com a árvore limpa, use `git pull --ff-only origin main`. Faça as alterações e rode os comandos abaixo. Se houver novas migrações, revise compatibilidade e backup antes de repetir A2 e A3. O deploy do GitHub não executa SQL no Supabase.

```bash
npm ci
npm run lint
npm run test
npm run build
git add -- <CAMINHO_DO_ARQUIVO_REVISADO>
git diff --cached --name-only
git diff --cached --check
git commit -m "Atualiza o WebPrez"
git push origin main
```

**Espere** um deployment automático de produção em **Vercel → Deployments**. Repita G. **Se falhar**, confira o commit, integração Git e branch de produção. Para trocar só variáveis, salve no painel e use **Redeploy**. Para atualizar apenas uma aula publicada, use **Atualizar publicação** no editor.

- [ ] **H2. Voltar à versão anterior.** Em **Vercel → projeto → Deployments**, localize uma versão de produção conhecida e compatível com o banco atual. Use **⋯ → Instant Rollback** ou **Rollback** no painel, confira o destino e confirme. **Espere** o domínio de produção servindo a versão anterior. Repita G1 e G5. O rollback não desfaz migrações, dados, publicações nem commits.

**Se a opção faltar**, pode não haver deployment anterior elegível ou permissão no plano. Para desfazer no Git um commit simples que causou o problema, comece com árvore limpa e confira o histórico.

```bash
git log --oneline -5
git revert <HASH_DO_COMMIT>
npm run test
npm run build
git push origin main
```

Não reverta cegamente commits com migrações já aplicadas. Preserve o histórico do banco e prepare uma correção compatível. Se houver conflito no Git, `git revert --abort` cancela a tentativa. Após um [Instant Rollback](https://vercel.com/docs/instant-rollback), verifique se a atribuição automática do domínio ficou pausada. Para retomar, selecione o deployment corrigido e use **Promote to Production**.

- [ ] **H3. Diagnosticar erros.** Abra **Vercel → Deployments → Build Logs** para instalação e compilação ou **Logs** para requisições das funções. No Supabase consulte **Logs Explorer**. Reproduza o problema uma vez, identifique o horário e confira a tabela. Não compartilhe cabeçalhos, tokens de links ou URLs completas da busca de GIFs.

| Sintoma | Ação e resultado esperado |
| --- | --- |
| Vite ou TypeScript falha no build | Confira Node 22.x, raiz e `npm ci`. Rode C1 no mesmo commit antes de tentar de novo. |
| Site diz que o Supabase não foi configurado | Confira os dois nomes `VITE_` e os valores de Production. Faça novo deploy até aparecer o login. |
| Login inválido ou acesso negado | Confira conta confirmada, projeto e UID em A5 e A8. O professor deve abrir a biblioteca. |
| `42501` com professor autenticado, tabela ou função ausente | Compare as seis versões, A4 e o vínculo do dono. Não desative RLS. O mesmo código sem sessão em C1 é esperado. |
| F5 em `/materias` dá 404 | Confira se [vercel.json](../vercel.json) está na raiz enviada, com a regra para `/index.html`, e se a saída é `dist`. Faça novo deploy. |
| API devolve HTML ou 404 inesperado | Confirme a pasta `api/` ao lado de `package.json` e as funções no deployment. Repita os dois testes de C2 trocando a origem local pela pública. |
| Pixabay 401, 403, 410 ou 503 | Entre novamente, confira o dono, refaça a busca expirada ou revise as variáveis de servidor, respectivamente. |
| Upload funciona para o professor, mas a foto falta para o aluno | Confira `SUPABASE_SECRET_KEY`, o projeto correto, 004 e o dono do arquivo. Atualize a publicação após revisar o conteúdo e teste em janela anônima. |
| Celular pede login da Vercel | Use o domínio estável de produção e reveja E4. Não distribua uma URL protegida de Preview. |
| Segredo publicado acidentalmente | Revogue ou rotacione no provedor, substitua nos ambientes afetados, faça novo deploy e saneie o histórico antes de continuar. |

**Conclusão esperada** — o professor edita após login, o aluno acessa apenas a cópia pelo link, e recarregar uma rota direta mantém o site funcional.
