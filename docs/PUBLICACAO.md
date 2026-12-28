# Publicar uma aula por link

## Configuração

1. Conclua a configuração de [conta e biblioteca](SUPABASE.md) e [mídia](MIDIA.md). No SQL Editor do Supabase, execute uma vez a [migração de publicações](../supabase/migrations/202612270003_publicacoes.sql). Em seguida, aplique [004](../supabase/migrations/202612270004_midias_publicadas.sql) e [005](../supabase/migrations/202612270005_numeracao.sql) em ordem. Para cópias anteriores à 004, revise o rascunho e use **Atualizar publicação** para liberar as imagens privadas novamente. O esquema `privado` deve continuar fora dos esquemas expostos na Data API.
2. Para servir as imagens privadas de aulas publicadas, crie uma [chave secreta do Supabase](https://supabase.com/docs/guides/getting-started/api-keys) no painel de API Keys. Configure `SUPABASE_SECRET_KEY` apenas no servidor, em .env.local para desenvolvimento e nas variáveis privadas da Vercel para produção. Nunca use prefixo VITE_ nessa chave. Não torne o bucket público.
3. Reinicie o Vite ou faça novo deploy. Abra a biblioteca no endereço que será usado pelos alunos. Um link gerado em localhost não funciona em outros dispositivos.

## Compartilhar

- Abra uma aula da biblioteca, aguarde o salvamento e escolha **Publicar**. Confirme para criar a cópia. O editor local avulso não publica.
- Use **Copiar link** ou **Ampliar QR code**. O link começa no slide 1. A navegação atualiza o último número de /a/:token/:slide. A rota também aceita um link sem o número.
- Em **Publicação**, escolha **Atualizar publicação** para substituir a cópia pelo rascunho salvo, mantendo o endereço. O botão fica indisponível se a publicação já corresponde à versão salva.
- **Despublicar** exige confirmação. O link antigo não volta a funcionar quando a aula é publicada de novo. Excluir a aula ou matéria também apaga a publicação.

## Limites de acesso

Qualquer pessoa com o link pode ler e redistribuir a cópia, inclusive o Markdown. Revogar o link impede novas consultas. Não é possível recolher conteúdo já aberto ou baixado. A cópia contém o título e o Markdown, e as mídias externas continuam dependendo dos provedores.

A única função de leitura anônima é ler_publicacao. Ela exige o token completo. A tabela fica no esquema privado e tem RLS. A função de servidor /api/midia-publicada só baixa um arquivo após a autorização dessa mesma RPC para o token, o dono e o caminho presentes na publicação. A chave secreta não entra no bundle. A rota do aluno usa noindex e não carrega o editor ou o cliente de login. O QR é gerado no navegador, com limite de 192 bytes de endereço. Em domínios excepcionalmente longos, use o link.

## Verificação

Abra uma janela privativa, teste o link e navegue para outro slide. Recarregue. Altere o rascunho em outra janela e confira que a cópia não mudou. Atualize a publicação, recarregue e confira o novo conteúdo. Despublique e verifique que o endereço mostra “Aula indisponível”.

Para integração em PostgREST local descartável na porta 35439, prepare um objeto de teste no bucket aulas com caminho `<uid>/<uid>.png` e owner_id do professor, configure JWT_TESTE com a sessão do professor de teste e execute `node scripts/publicacoes.mjs`. O teste cria e remove seus próprios registros. Ele verifica privacidade, isolamento, troca de versão, acesso a mídia, revogação, republicação e exclusão.
