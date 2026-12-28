# Configurar o WebPrez

Este roteiro usa o aplicativo local com um projeto hospedado no Supabase. As operações de banco atingem o projeto vinculado. Para experimentar, use um projeto de teste.

## 1. Preparar o ambiente

Na raiz do repositório, use a versão do Node de [`.nvmrc`](../.nvmrc). Com nvm instalado, execute os comandos abaixo. O último preserva um arquivo local já existente.

```sh
nvm install
nvm use
npm ci
test -f .env.local || cp .env.example .env.local
```

Preencha apenas `.env.local`, ignorado pelo Git. Mantenha [`.env.example`](../.env.example) com marcadores. Nunca grave credenciais reais em migrações, scripts, documentação ou outros arquivos versionados.

| Variável da aplicação | Visibilidade | Onde obter e como usar |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Pública | No projeto Supabase, abra **Connect** e copie **Project URL**. Use `https://<PROJECT_REF>.supabase.co` sem barra final, sem `/rest/v1` e sem a string de conexão do Postgres. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Pública | Em **Project Settings → API Keys**, copie ou crie a chave **Publishable** com prefixo `sb_publishable_`. Usada pelo navegador e pelas funções. |
| `SUPABASE_SECRET_KEY` | Secreta | Na mesma página, crie uma **Secret key** dedicada ao servidor com prefixo `sb_secret_`. Necessária para entregar imagens privadas de aulas publicadas. |
| `PIXABAY_API_KEY` | Secreta | Entre no Pixabay e copie a chave exibida no parâmetro `key` da [documentação da API](https://pixabay.com/api/docs/). Usada só por `/api/pixabay`. |

A [chave publicável substitui a antiga chave `anon` e a secreta substitui `service_role`](https://supabase.com/docs/guides/getting-started/api-keys). Os nomes `anon` e `authenticated` no SQL continuam sendo papéis do Postgres. O aplicativo exige o prefixo publicável. A chave secreta contorna a RLS e jamais deve chegar ao navegador.

- O [cliente](../src/lib/supabase.ts) usa a chave publicável. A [leitura do aluno](../src/features/publish/leitura.ts) envia essa chave no cabeçalho `apikey`.
- [Pixabay](../api/pixabay.ts) valida o token de sessão do professor e usa a chave publicável com essa sessão. [Mídia publicada](../api/midia-publicada.ts) consulta `ler_publicacao` com a chave publicável e só usa a secreta para baixar o arquivo autorizado.
- O [Vite](https://vite.dev/guide/env-and-mode) inclui valores `VITE_` no código do navegador. Na [Vercel](https://vercel.com/docs/environment-variables), cadastre as quatro variáveis em **Settings → Environment Variables** nos ambientes desejados e faça novo deploy. Reserve os segredos de produção para produção.

## 2. Vincular e migrar

Use a [CLI do Supabase via npx](https://supabase.com/docs/guides/local-development/cli/getting-started). Copie o **Project ID** em **Project Settings → General**. Substitua `<PROJECT_REF>` pelo identificador. Autentique-se pelo fluxo da CLI e, se solicitado, informe a senha do banco no prompt interativo. Não use uma chave de API como senha.

```sh
npx supabase login
test -f supabase/config.toml || npx supabase init
npx supabase link --project-ref '<PROJECT_REF>'
npx supabase migration list --linked
npx supabase db push --linked --dry-run
```

Confira o destino e a [lista de migrações](../supabase/migrations). Em projeto novo, espere as versões `202612270001` a `202612270006`, em ordem. Elas criam biblioteca, mídia, publicações, autorização dos arquivos publicados, numeração automática e privilégios mínimos da Data API. Se já executou SQL manualmente, **pare se houver divergência entre o histórico e o esquema**. Compare os arquivos aplicados antes de [reconciliar o histórico](https://supabase.com/docs/reference/cli/supabase-migration-repair). Reexecutar migrações pode falhar ou alterar dados.

Após conferir a simulação, [aplique as pendentes](https://supabase.com/docs/guides/deployment/database-migrations) e confirme que as colunas local e remota coincidem.

```sh
npx supabase db push --linked
npx supabase migration list --linked
```

Para publicações anteriores à migração 004, revise o rascunho antes de usar **Atualizar publicação**. Isso substitui a cópia compartilhada e libera as imagens privadas referenciadas nela.

## 3. Configurar o painel do Supabase

1. Em [Authentication → Sign In / Providers](https://supabase.com/docs/guides/auth/general-configuration), habilite **Email** com senha. Desative **Allow new users to sign up**, acesso anônimo do Auth e demais provedores. Salve. Os alunos acessam a função por token sem criar usuários.
2. Em **Authentication → Users → Add user → Create new user**, crie somente o professor com e-mail e senha e marque **Auto Confirm User**. Se a conta existir, reutilize-a. Copie o **User UID**.
3. Em [Authentication → URL Configuration](https://supabase.com/docs/guides/auth/redirect-urls), defina **Site URL** como `https://<DOMINIO>` ou, enquanto desenvolver, `http://localhost:5173`. Em **Redirect URLs**, autorize as URLs exatas usadas, como `http://localhost:5173/` e `https://<DOMINIO>/`. Ajuste a porta se necessário. O login por senha atual não exige rota de callback. Evite curingas em produção.
4. Em **Storage → Buckets**, confirme que a migração 002 criou [`aulas` privado](https://supabase.com/docs/guides/storage/buckets/fundamentals), limite de 10 MiB, tipos `image/jpeg`, `image/png` e `image/webp`. Confira as políticas `ler_midia` e `inserir_midia` em `storage.objects`. O professor usa a pasta do próprio UID. Não habilite leitura pública.
5. Na configuração da **Data API**, mantenha `public` exposto e `privado` fora dos esquemas expostos. Preserve a RLS e as permissões das migrações.

## 4. Registrar o dono e configurar GIFs

No **SQL Editor**, substitua o marcador pelo UID da conta. A tabela admite um único dono. Repetir para o mesmo UID é seguro. Um UID diferente causa erro sem trocar o professor.

```sql
insert into privado.professor (id)
values ('<UID_DO_PROFESSOR>'::uuid)
on conflict (id) do nothing;
```

Para GIFs, crie a aplicação em [KLIPY Partner Panel → API Keys](https://partner.klipy.com/). Mantenha os anúncios desativados, teste e solicite acesso de produção conforme o [guia oficial](https://docs.klipy.com/getting-started). A chave KLIPY é restrita ao professor e fica no banco, fora das variáveis de ambiente. A RLS só permite a leitura pelo dono autenticado. O navegador dele recebe a chave para consultar o provedor diretamente.

Prefira inserir ou editar `owner_id` e `app_key` em **Table Editor → public.klipy_keys** para evitar gravar a chave no histórico SQL. O modelo equivalente abaixo também serve para rotação. Use apenas em ambiente privado, sem salvar consultas com valores reais. O comando deve afetar uma linha.

```sql
insert into public.klipy_keys (owner_id, app_key)
select id, '<CHAVE_KLIPY>'
from privado.professor
where id = '<UID_DO_PROFESSOR>'::uuid
on conflict (owner_id) do update
set app_key = excluded.app_key;
```

## 5. Rodar e verificar

```sh
npm run dev
```

Abra o endereço impresso pelo Vite, geralmente `http://localhost:5173/materias`. O plugin `api-local` em [vite.config.ts](../vite.config.ts) executa `/api/pixabay` e `/api/midia-publicada` na mesma origem. Reinicie após editar `.env.local`. Não é preciso rodar outro servidor. `npm run preview` serve o build sem esse plugin.

- Entre como professor, crie uma aula, edite e recarregue após salvar. Em **+ Mídia**, teste busca de imagens, GIFs e upload.
- Publique uma aula de teste com imagem própria. Em janela privativa, confirme que o link exibe a imagem e que a biblioteca exige login. Despublique e confira que uma nova abertura do link falha.
- Execute `node scripts/sem-sessao.mjs` para conferir a rejeição de leitura direta de matérias e aulas. Para validar o código, execute `npm run lint`, `npm run test` e `npm run build`.

### Variáveis opcionais dos scripts de teste

| Variável | Visibilidade e origem |
| --- | --- |
| `API_LOCAL` | URL pública da raiz de um PostgREST local de teste, sem credenciais. O script `sem-sessao.mjs` a lê do processo. Omita para usar o projeto configurado e sua chave publicável. |
| `JWT_TESTE` | Segredo temporário da sessão do professor de teste, obtido no Auth do ambiente descartável. Forneça apenas ao processo de [teste de publicações](../scripts/publicacoes.mjs). Esse script cria e remove registros e requer o cenário local descrito em [PUBLICACAO.md](PUBLICACAO.md). |

Nenhuma dessas duas variáveis é necessária para iniciar o site.
