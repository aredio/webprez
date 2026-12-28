begin;

-- Sem acesso à tabela pela Data API, inclusive para o professor.
create table privado.publicacoes (
  aula_id uuid primary key references public.lessons(id) on delete cascade,
  dono uuid not null references privado.professor(id) on delete cascade,
  token text unique not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  titulo text not null,
  markdown text not null,
  versao timestamptz not null
);
alter table privado.publicacoes enable row level security;
revoke all on privado.publicacoes from public, anon, authenticated;

create function public.gerir_publicacao(
  p_aula uuid, p_acao text, p_versao timestamptz default null, p_token text default null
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
  if p_acao = 'publicar' and atual.token is null then
    insert into privado.publicacoes (aula_id, dono, titulo, markdown, versao)
      values (aula.id, aula.owner_id, aula.titulo, aula.markdown, aula.atualizado_em)
      returning * into atual;
  elsif p_acao = 'atualizar' and atual.token is not null then
    update privado.publicacoes set titulo = aula.titulo, markdown = aula.markdown, versao = aula.atualizado_em
      where aula_id = p_aula returning * into atual;
  else
    raise exception 'Operação indisponível';
  end if;
  return jsonb_build_object('token', atual.token, 'versao', atual.versao);
end $$;
revoke all on function public.gerir_publicacao(uuid,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.gerir_publicacao(uuid,text,timestamptz,text) to authenticated;

-- Retorna um único objeto. Não aceita prefixos, padrões de busca nem identificadores internos.
create function public.ler_publicacao(p_token text, p_arquivo text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare copia privado.publicacoes%rowtype;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null; end if;
  select * into copia from privado.publicacoes where token = p_token;
  if not found then return null; end if;
  if p_arquivo is not null then
    if split_part(p_arquivo,'/',1) = copia.dono::text
       and p_arquivo ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
       and strpos(copia.markdown, '/storage/v1/object/authenticated/aulas/' || p_arquivo) > 0 then
      return jsonb_build_object('arquivo', p_arquivo);
    end if;
    return null;
  end if;
  return jsonb_build_object('titulo', copia.titulo, 'markdown', copia.markdown);
end $$;
revoke all on function public.ler_publicacao(text,text) from public, anon, authenticated;
grant execute on function public.ler_publicacao(text,text) to anon, authenticated;
commit;
