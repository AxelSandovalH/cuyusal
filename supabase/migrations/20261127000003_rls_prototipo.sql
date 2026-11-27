-- PROTOTIPO: sin inicio de sesión. RLS queda activo con una política abierta.
-- NO publicar en internet así. Las políticas por rol de la fase 2 están en
-- supabase/fase2/rls_por_rol.sql (no se aplican automáticamente).

do $$
declare
  t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy prototipo_acceso_total on public.%I for all to anon, authenticated using (true) with check (true)', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to anon, authenticated', t);
  end loop;
end $$;

-- Solo la edición de recetas borra filas.
grant delete on receta_ingredientes to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
