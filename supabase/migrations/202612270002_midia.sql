begin;

create table public.klipy_keys (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  app_key text not null check (length(btrim(app_key)) > 0)
);
alter table public.klipy_keys enable row level security;
revoke all on public.klipy_keys from public, anon, authenticated;
grant select on public.klipy_keys to authenticated;
create policy leitura_professor on public.klipy_keys for select to authenticated
  using (owner_id = (select auth.uid()) and (select public.eh_professor()));

create table public.pixabay_cache (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  consulta text not null,
  pagina integer not null,
  resultado jsonb not null,
  expira_em timestamptz not null,
  primary key (owner_id, consulta, pagina)
);
alter table public.pixabay_cache enable row level security;
revoke all on public.pixabay_cache from public, anon, authenticated;
grant select, insert, update, delete on public.pixabay_cache to authenticated;
create policy cache_professor on public.pixabay_cache for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.eh_professor()))
  with check (owner_id = (select auth.uid()) and (select public.eh_professor()));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('aulas', 'aulas', false, 10485760, array['image/jpeg','image/png','image/webp']);

create policy ler_midia on storage.objects for select to authenticated
  using (bucket_id = 'aulas' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.eh_professor()));
create policy inserir_midia on storage.objects for insert to authenticated
  with check (bucket_id = 'aulas' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.eh_professor()));
commit;
