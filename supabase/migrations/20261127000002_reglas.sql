-- Reglas de integridad y operaciones que escriben en varias tablas a la vez.

-- Kilos disponibles para envasar: sal seca más ingredientes limpios.
create function kg_utiles_lote(p_lote bigint) returns numeric
language sql stable
return (
  select coalesce(l.peso_seco_kg, 0)
       + coalesce((select sum(kg_limpio) from lote_ingredientes where lote_id = l.id), 0)
  from lotes l where l.id = p_lote
);

-- Bolsas envasadas de un lote en una presentación.
create function bolsas_envasadas(p_lote bigint, p_presentacion bigint) returns numeric
language sql stable
return (
  select coalesce(sum(r.cantidad), 0)
  from registros_produccion r join actividades a on a.id = r.actividad_id
  where r.lote_id = p_lote and r.presentacion_id = p_presentacion
    and a.suma_inventario and not r.anulado
);

-- Bolsas de un lote en una presentación que ya están en tarimas.
create function bolsas_en_tarimas(p_lote bigint, p_presentacion bigint) returns numeric
language sql stable
return (
  select coalesce(sum(c.bolsas), 0)
  from tarima_contenido c join pedido_lineas pl on pl.id = c.pedido_linea_id
  where c.lote_id = p_lote and pl.presentacion_id = p_presentacion
);

-- Valida cada registro de producción.
create function validar_registro() returns trigger language plpgsql as $$
declare
  act actividades;
  lot lotes;
  linea pedido_lineas;
  kg_usados numeric;
  kg_disponibles numeric;
begin
  select * into act from actividades where id = new.actividad_id;
  select * into lot from lotes where id = new.lote_id;

  if act.unidad in ('saco', 'bolsa', 'tarima') and new.cantidad <> trunc(new.cantidad) then
    raise exception 'La cantidad debe ser un número entero.';
  end if;

  if not act.suma_inventario then
    if new.pedido_linea_id is not null then
      raise exception 'Solo el envasado se liga a un pedido.';
    end if;
    return new;
  end if;

  if new.presentacion_id is null then
    raise exception 'Falta la presentación de la bolsa.';
  end if;
  if lot.peso_seco_kg is null then
    raise exception 'El lote % todavía no tiene peso seco.', lot.folio;
  end if;
  if new.pedido_linea_id is not null then
    select * into linea from pedido_lineas where id = new.pedido_linea_id;
    if linea.producto_id <> lot.producto_id or linea.presentacion_id <> new.presentacion_id then
      raise exception 'El lote o la presentación no corresponden al pedido.';
    end if;
  end if;

  if not new.anulado then
    select coalesce(sum(r.cantidad * p.gramos), 0) / 1000 into kg_usados
    from registros_produccion r
    join actividades a on a.id = r.actividad_id
    join presentaciones p on p.id = r.presentacion_id
    where r.lote_id = new.lote_id and a.suma_inventario and not r.anulado
      and r.id is distinct from new.id;
    kg_usados := kg_usados + new.cantidad * (select gramos from presentaciones where id = new.presentacion_id) / 1000.0;
    kg_disponibles := kg_utiles_lote(new.lote_id);
    if kg_usados > kg_disponibles then
      raise exception 'El lote % no alcanza: tiene % kg y se envasarían % kg.',
        lot.folio, round(kg_disponibles), round(kg_usados);
    end if;
  end if;
  return new;
end $$;

create trigger registros_validar before insert or update on registros_produccion
for each row execute function validar_registro();

-- Al corregir o anular, no se puede quedar por debajo de lo ya emplayado.
create function validar_correccion() returns trigger language plpgsql as $$
begin
  if old.presentacion_id is not null
     and bolsas_envasadas(old.lote_id, old.presentacion_id)
         < bolsas_en_tarimas(old.lote_id, old.presentacion_id) then
    raise exception 'No se puede: esas bolsas ya están en una tarima.';
  end if;
  return null;
end $$;

create trigger registros_validar_correccion after update on registros_produccion
for each row execute function validar_correccion();

-- Lote nuevo a partir de sacos de una o varias entradas.
-- p_entradas: [{"entrada_id": 1, "sacos": 20}]
create function crear_lote(p_producto bigint, p_fecha date, p_entradas jsonb) returns bigint
language plpgsql as $$
declare
  nuevo bigint;
  item record;
  ent entradas_sal;
  usados integer;
  tipo_producto text;
begin
  if coalesce(jsonb_array_length(p_entradas), 0) = 0 then
    raise exception 'Agrega al menos una entrada de sal.';
  end if;
  select tipo into tipo_producto from productos where id = p_producto;
  insert into lotes (producto_id, fecha_inicio) values (p_producto, p_fecha) returning id into nuevo;
  for item in select * from jsonb_to_recordset(p_entradas) as x(entrada_id bigint, sacos integer) loop
    select * into ent from entradas_sal where id = item.entrada_id for update;
    -- Las sales de sabor se preparan sobre sal de grano (por validar).
    if ent.tipo_sal <> (case when tipo_producto = 'flor' then 'flor' else 'grano' end) then
      raise exception 'La entrada % es de sal de %, no sirve para este producto.', ent.folio, ent.tipo_sal;
    end if;
    select coalesce(sum(sacos), 0) into usados from lote_entradas where entrada_id = item.entrada_id;
    if usados + item.sacos > ent.sacos then
      raise exception 'La entrada % solo tiene % sacos disponibles.', ent.folio, ent.sacos - usados;
    end if;
    insert into lote_entradas values (nuevo, item.entrada_id, item.sacos);
  end loop;
  return nuevo;
end $$;

-- Primer pesaje (sal seca y limpia). Para sal de sabor guarda además los
-- ingredientes requeridos, calculados por la aplicación a partir de la receta.
-- p_ingredientes: [{"ingrediente_id":1,"kg_requerido":10,"merma_esperada_pct":25}]
create function registrar_peso_seco(p_lote bigint, p_kg numeric, p_fecha date, p_ingredientes jsonb)
returns void language plpgsql as $$
declare
  nominal numeric;
begin
  select sum(le.sacos * e.kg_por_saco) into nominal
  from lote_entradas le join entradas_sal e on e.id = le.entrada_id
  where le.lote_id = p_lote;
  if p_kg > nominal then
    raise exception 'El peso seco no puede ser mayor al peso húmedo (% kg).', round(nominal);
  end if;
  update lotes set peso_seco_kg = p_kg, fecha_pesaje = p_fecha, estado = 'envasado'
  where id = p_lote and estado = 'secado';
  if not found then
    raise exception 'Ese lote ya tiene peso seco registrado.';
  end if;
  insert into lote_ingredientes (lote_id, ingrediente_id, kg_requerido, merma_esperada_pct)
  select p_lote, x.ingrediente_id, x.kg_requerido, x.merma_esperada_pct
  from jsonb_to_recordset(coalesce(p_ingredientes, '[]'::jsonb))
    as x(ingrediente_id bigint, kg_requerido numeric, merma_esperada_pct numeric);
end $$;

-- p_lineas: [{"producto_id":1,"presentacion_id":2,"bolsas":100,"precio_bolsa":12}]
create function crear_pedido(p_cliente bigint, p_tipo text, p_fecha date, p_compromiso date, p_lineas jsonb)
returns bigint language plpgsql as $$
declare
  nuevo bigint;
begin
  if coalesce(jsonb_array_length(p_lineas), 0) = 0 then
    raise exception 'Agrega al menos un producto al pedido.';
  end if;
  insert into pedidos (cliente_id, tipo, fecha, fecha_compromiso)
  values (p_cliente, p_tipo, p_fecha, p_compromiso) returning id into nuevo;
  insert into pedido_lineas (pedido_id, producto_id, presentacion_id, bolsas, precio_bolsa)
  select nuevo, x.producto_id, x.presentacion_id, x.bolsas, x.precio_bolsa
  from jsonb_to_recordset(p_lineas)
    as x(producto_id bigint, presentacion_id bigint, bolsas integer, precio_bolsa numeric);
  return nuevo;
end $$;

-- p_contenido: [{"lote_id":1,"pedido_linea_id":2,"bolsas":500}]
create function crear_tarima(p_pedido bigint, p_fecha date, p_contenido jsonb)
returns bigint language plpgsql as $$
declare
  nueva bigint;
  item record;
  linea pedido_lineas;
  lot lotes;
  libres integer;
  ya integer;
  peso numeric := 0;
begin
  if coalesce(jsonb_array_length(p_contenido), 0) = 0 then
    raise exception 'La tarima está vacía.';
  end if;
  insert into tarimas (pedido_id, fecha_emplaye) values (p_pedido, p_fecha) returning id into nueva;
  for item in select * from jsonb_to_recordset(p_contenido)
    as x(lote_id bigint, pedido_linea_id bigint, bolsas integer) loop
    select * into lot from lotes where id = item.lote_id for update;
    select * into linea from pedido_lineas where id = item.pedido_linea_id;
    if linea.pedido_id <> p_pedido then
      raise exception 'Ese producto no pertenece al pedido.';
    end if;
    if linea.producto_id <> lot.producto_id then
      raise exception 'El lote % es de otro producto.', lot.folio;
    end if;
    libres := bolsas_envasadas(lot.id, linea.presentacion_id) - bolsas_en_tarimas(lot.id, linea.presentacion_id);
    if item.bolsas > libres then
      raise exception 'El lote % solo tiene % bolsas sin emplayar.', lot.folio, libres;
    end if;
    select coalesce(sum(bolsas), 0) into ya from tarima_contenido where pedido_linea_id = linea.id;
    if ya + item.bolsas > linea.bolsas then
      raise exception 'Con esta tarima se excede lo pedido (faltan % bolsas).', linea.bolsas - ya;
    end if;
    insert into tarima_contenido values (nueva, item.lote_id, item.pedido_linea_id, item.bolsas);
    peso := peso + item.bolsas * (select gramos from presentaciones where id = linea.presentacion_id) / 1000.0;
  end loop;
  if peso > 1000 then
    raise exception 'La tarima pesaría % kg; el máximo es 1,000 kg.', round(peso);
  end if;
  return nueva;
end $$;

-- p_ingredientes: [{"ingrediente_id":1,"kg_por_kg_sal":0.3,"merma_esperada_pct":25}]
create function guardar_receta(p_receta bigint, p_ingredientes jsonb) returns void
language plpgsql as $$
begin
  if coalesce(jsonb_array_length(p_ingredientes), 0) = 0 then
    raise exception 'La receta necesita al menos un ingrediente.';
  end if;
  delete from receta_ingredientes where receta_id = p_receta;
  insert into receta_ingredientes
  select p_receta, x.ingrediente_id, x.kg_por_kg_sal, x.merma_esperada_pct
  from jsonb_to_recordset(p_ingredientes)
    as x(ingrediente_id bigint, kg_por_kg_sal numeric, merma_esperada_pct numeric);
end $$;
