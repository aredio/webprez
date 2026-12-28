begin;
alter table privado.publicacoes add column midias text[] not null default '{}';
-- Cópias antigas ficam sem acesso a arquivos até o professor atualizar o link.
update privado.publicacoes set versao = '-infinity';
drop function public.gerir_publicacao(uuid,text,timestamptz,text);

create function public.gerir_publicacao(
  p_aula uuid, p_acao text, p_versao timestamptz default null, p_token text default null, p_midias text[] default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  aula public.lessons%rowtype;
  atual privado.publicacoes%rowtype;
begin
  if not public.eh_professor() then raise insufficient_privilege; end if;
  select * into strict aula from public.lessons
    where id = p_aula and owner_id = auth.uid() for update;
  select * into atual from privado.publicacoes where aula_id = p_aula;
  if p_acao = 'consultar' then
    return jsonb_build_object('token', atual.token, 'versao', atual.versao);
  end if;
  if p_token is distinct from atual.token then raise exception 'Link alterado'; end if;
  if p_acao = 'despublicar' and atual.token is not null then
    delete from privado.publicacoes where aula_id = p_aula;
    return jsonb_build_object('token', null, 'versao', null);
  end if;
  if p_versao is distinct from aula.atualizado_em then raise exception 'Versão desatualizada'; end if;
  if p_midias is null or exists (
    select 1 from unnest(p_midias) as m(caminho)
    where caminho is null or split_part(caminho,'/',1) <> aula.owner_id::text
       or caminho !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'aulas'
         and o.name = caminho and o.owner_id = aula.owner_id::text)
  ) then raise exception 'Lista de mídias inválida'; end if;
  if p_acao = 'publicar' and atual.token is null then
    insert into privado.publicacoes (aula_id, dono, titulo, markdown, versao, midias)
      values (aula.id, aula.owner_id, aula.titulo, aula.markdown, aula.atualizado_em, p_midias)
      returning * into atual;
  elsif p_acao = 'atualizar' and atual.token is not null then
    update privado.publicacoes set titulo = aula.titulo, markdown = aula.markdown, versao = aula.atualizado_em, midias = p_midias
      where aula_id = p_aula returning * into atual;
  else
    raise exception 'Operação indisponível';
  end if;
  return jsonb_build_object('token', atual.token, 'versao', atual.versao);
end $$;
revoke all on function public.gerir_publicacao(uuid,text,timestamptz,text,text[]) from public, anon, authenticated;
grant execute on function public.gerir_publicacao(uuid,text,timestamptz,text,text[]) to authenticated;

-- Retorna um único objeto. Não aceita prefixos, padrões de busca nem identificadores internos.
create or replace function public.ler_publicacao(p_token text, p_arquivo text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare copia privado.publicacoes%rowtype;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into copia from privado.publicacoes where token = p_token;
  if not found then return null; end if;
  if p_arquivo is not null then
    if p_arquivo = any(copia.midias) then
      return jsonb_build_object('arquivo', p_arquivo);
    end if;
    return null;
  end if;
  return jsonb_build_object('titulo', copia.titulo, 'markdown', copia.markdown);
end $$;
revoke all on function public.ler_publicacao(text,text) from public, anon, authenticated;
grant execute on function public.ler_publicacao(text,text) to anon, authenticated;
commit;
