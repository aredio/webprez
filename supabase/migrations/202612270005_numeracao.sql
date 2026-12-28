begin;
create function privado.numerar_aula() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Serializa a reserva por matéria antes de consultar o máximo já confirmado.
  perform 1 from public.subjects where id = new.subject_id and owner_id = new.owner_id for update;
  if not found then raise insufficient_privilege; end if;
  select coalesce(max(numero), 0) + 1 into new.numero
    from public.lessons where subject_id = new.subject_id;
  return new;
end $$;
create trigger numerar_aula before insert on public.lessons
  for each row when (new.numero is null) execute function privado.numerar_aula();
commit;
