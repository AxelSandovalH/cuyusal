-- FASE 2 (no se aplica en el prototipo).
-- Requiere activar Auth en supabase/config.toml y dar de alta un perfil por usuario.
-- Roles: 'admin' ve y edita todo; 'trabajador' captura y consulta solo lo suyo.

begin;

create table perfiles (
  usuario_id uuid primary key references auth.users on delete cascade,
  rol text not null check (rol in ('admin', 'trabajador')),
  trabajador_id bigint references trabajadores,
  check (rol = 'admin' or trabajador_id is not null)
);
alter table perfiles enable row level security;

create function es_admin() returns boolean
language sql stable security definer set search_path = public
return exists (select 1 from perfiles where usuario_id = auth.uid() and rol = 'admin');

create function mi_trabajador() returns bigint
language sql stable security definer set search_path = public
return (select trabajador_id from perfiles where usuario_id = auth.uid());

create policy perfil_propio on perfiles for select to authenticated
  using (usuario_id = auth.uid() or es_admin());
grant select on perfiles to authenticated;

do $$
declare
  t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename <> 'perfiles' loop
    execute format('drop policy if exists prototipo_acceso_total on public.%I', t);
    execute format('revoke all on public.%I from anon', t);
    execute format(
      'create policy admin_todo on public.%I for all to authenticated using (es_admin()) with check (es_admin())', t);
  end loop;

  -- Lo que un trabajador necesita leer para capturar (sin clientes ni precios).
  foreach t in array array['productos', 'presentaciones', 'actividades', 'tarifas', 'lotes'] loop
    execute format('create policy lectura_trabajador on public.%I for select to authenticated using (true)', t);
  end loop;
end $$;

create policy trabajador_se_ve on trabajadores for select to authenticated
  using (id = mi_trabajador());
create policy trabajador_ve_lo_suyo on registros_produccion for select to authenticated
  using (trabajador_id = mi_trabajador());
create policy trabajador_captura on registros_produccion for insert to authenticated
  with check (trabajador_id = mi_trabajador() and fecha = hoy_mx() and not anulado);
create policy trabajador_deshace_hoy on registros_produccion for update to authenticated
  using (trabajador_id = mi_trabajador() and fecha = hoy_mx())
  with check (trabajador_id = mi_trabajador() and fecha = hoy_mx());

-- El portal público sigue funcionando: solo usa catalogo_portal() y
-- enviar_solicitud(), que se ejecutan con permisos propios.

-- Pendiente en fase 2: calcular tarifa_aplicada en el servidor, exponer a la
-- captura los pedidos sin precios (vista) y revisar los permisos de funciones.

commit;
