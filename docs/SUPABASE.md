# WebPrez com uma conta

## Painel do Supabase

1. Crie ou selecione o projeto. Em **Authentication → Sign In / Providers**, habilite **Email** com senha. Em **User Signups**, desative **Allow new users to sign up** e o login anônimo. Salve. Deixe os outros provedores desativados.
2. Em **Authentication → Users → Add user → Create new user**, informe e-mail e senha do professor e marque a confirmação automática do e-mail. Copie o **User UID**. Para uma conta já existente, copie o UID dela.
3. No **SQL Editor**, execute uma vez [a migração completa](../supabase/migrations/202612270001_biblioteca.sql). Aplique também a [numeração automática](../supabase/migrations/202612270005_numeracao.sql) após as migrações anteriores. Pule as migrações já aplicadas.
4. Em outra consulta no SQL Editor, substitua o valor entre aspas pelo UID do passo 2 e execute o comando abaixo. Sem esse vínculo, ninguém acessa a biblioteca. A restrição da tabela permite um único professor.

```sql
insert into privado.professor (id) values ('COLE-O-UID-AQUI'::uuid);
```

5. Em **Connect** ou **Settings → API Keys**, obtenha a URL do projeto e a chave publicável (prefixo `sb_publishable_`). Mantenha a Data API habilitada para o esquema `public`. Não exponha o esquema `privado`.

## Aplicativo

Copie `.env.example` para `.env.local` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Variáveis VITE são públicas no build. Nunca coloque senha, chave secreta ou service_role nelas. Na Vercel, configure os mesmos valores e faça um novo deploy.

Com a versão do Node indicada em .nvmrc, execute `npm ci` e `npm run dev`. Abra /materias e entre. O editor da biblioteca usa /materias/:materia/aula/:numero/:slide, com UUID da matéria e números a partir de 1. Mover uma aula troca seu número com o da vizinha e altera o endereço. Excluir uma matéria apaga suas aulas após confirmação.

## Validação

- Crie uma matéria e uma aula. Execute `node scripts/sem-sessao.mjs` na raiz. O teste usa apenas a chave publicável e requer HTTP 401 ou 403 com código PostgreSQL 42501 nas duas tabelas. Um erro de chave inválida não conta como aprovação.
- Abra a aula em duas abas. Ao salvar na primeira, a segunda deve sincronizar se estiver limpa. Edite nas duas antes do salvamento para gerar conflito. Continue digitando, recarregue e compare, restaure ou exporte a cópia de recuperação. A atualização exige que o ID e a versão do servidor ainda coincidam.
- Desconecte a rede com a aula aberta, edite e reconecte. A fila repete o envio. No carregamento, um rascunho de outra versão fica disponível para download e o servidor prevalece.
- Para recuperar o texto do antigo /editor, entre na conta, abra **Rascunho local**, exporte o .md e importe na matéria. A importação cria uma nova aula. O rascunho avulso não é enviado automaticamente.
- Em computador compartilhado, lembre que cópias de recuperação e rascunhos pendentes e avulsos ficam no armazenamento do navegador mesmo após sair. Use um perfil privado do professor.

Referências oficiais do Supabase sobre [cadastros](https://supabase.com/docs/guides/auth/general-configuration), [chaves](https://supabase.com/docs/guides/getting-started/api-keys) e [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).
