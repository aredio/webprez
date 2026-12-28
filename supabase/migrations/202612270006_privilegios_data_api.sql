begin;

-- USAGE permite resolver nomes, sem conceder leitura de tabelas.
grant usage on schema public to anon, authenticated;

-- trocar_posicao usa os privilégios do chamador para atualizar ordem e numero.
-- A numeração de novas aulas é atribuída pelo gatilho da migração 005.
revoke update (nome, cor) on public.subjects from authenticated;
revoke insert (numero), update (titulo) on public.lessons from authenticated;

-- A consulta do professor seleciona apenas a chave. A RLS filtra pelo dono.
revoke select on public.klipy_keys from authenticated;
grant select (app_key) on public.klipy_keys to authenticated;

-- O aluno e a função de mídia consultam a cópia sem enviar sessão de usuário.
revoke execute on function public.ler_publicacao(text,text) from authenticated;
grant execute on function public.ler_publicacao(text,text) to anon;

commit;
