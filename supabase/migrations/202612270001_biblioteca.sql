begin;
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
create table privado.professor (
  unico boolean primary key default true check (unico),
  id uuid not null unique references auth.users(id) on delete cascade
);
alter table privado.professor enable row level security;

create function public.eh_professor() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from privado.professor where id = auth.uid()) $$;
revoke all on function public.eh_professor() from public, anon;
grant execute on function public.eh_professor() to authenticated;

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (btrim(nome) <> ''),
  cor text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),
  ordem integer not null check (ordem > 0),
  unique (owner_id, id),
  unique (owner_id, ordem) deferrable initially immediate
);
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  subject_id uuid not null,
  numero integer not null check (numero > 0),
  titulo text not null check (btrim(titulo) <> ''),
  markdown text not null default '',
  atualizado_em timestamptz not null default clock_timestamp(),
  foreign key (owner_id, subject_id) references public.subjects(owner_id, id) on delete cascade,
  unique (subject_id, numero) deferrable initially immediate
);

alter table public.subjects enable row level security;
alter table public.lessons enable row level security;
revoke all on public.subjects, public.lessons from public, anon, authenticated;
grant select, delete on public.subjects, public.lessons to authenticated;
grant insert(nome,cor,ordem), update(nome,cor,ordem) on public.subjects to authenticated;
grant insert(subject_id,numero,titulo,markdown), update(numero,titulo,markdown) on public.lessons to authenticated;

create policy dono on public.subjects for all to authenticated
using (owner_id = (select auth.uid()) and (select public.eh_professor()))
with check (owner_id = (select auth.uid()) and (select public.eh_professor()));
create policy dono on public.lessons for all to authenticated
using (owner_id = (select auth.uid()) and (select public.eh_professor()))
with check (owner_id = (select auth.uid()) and (select public.eh_professor()));

create function privado.versionar() returns trigger language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := greatest(clock_timestamp(), old.atualizado_em + interval '1 microsecond');
  return new;
end $$;
create trigger versionar before update on public.lessons
for each row execute function privado.versionar();

-- Uma única instrução por troca. As restrições são verificadas ao final da instrução.
create function public.trocar_posicao(materia uuid, primeiro uuid, segundo uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare total integer;
begin
  if materia is null then
    update public.subjects a set ordem = b.ordem from public.subjects b
      where (a.id = primeiro and b.id = segundo) or (a.id = segundo and b.id = primeiro);
  else
    update public.lessons a set numero = b.numero from public.lessons b
      where a.subject_id = materia and b.subject_id = materia
      and ((a.id = primeiro and b.id = segundo) or (a.id = segundo and b.id = primeiro));
  end if;
  get diagnostics total = row_count;
  if total <> 2 then raise exception 'Posições indisponíveis'; end if;
end $$;
revoke all on function public.trocar_posicao(uuid,uuid,uuid) from public, anon;
grant execute on function public.trocar_posicao(uuid,uuid,uuid) to authenticated;
commit;
