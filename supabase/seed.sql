-- DATOS DE EJEMPLO (ficticios). Nombres, tarifas, precios y recetas son inventados.
-- Las fechas son relativas a hoy para que la semana actual siempre tenga datos.

insert into trabajadores (id, nombre) values
  (1, 'María González'), (2, 'Rosa Hernández'), (3, 'Guadalupe Ramírez'),
  (4, 'Juana Martínez'), (5, 'Leticia Torres'), (6, 'José Luis Ávila');

insert into productos (id, nombre, tipo) values
  (1, 'Sal de mar en grano', 'grano'),
  (2, 'Flor de Sal', 'flor'),
  (3, 'Sal con maracuyá', 'sabor'),
  (4, 'Sal con chipotle', 'sabor'),
  (5, 'Sal con ajo', 'sabor'),
  (6, 'Sal con cebolla y ajo', 'sabor'),
  (7, 'Sal con romero', 'sabor'),
  (8, 'Sal con cebolla', 'sabor');

insert into presentaciones (id, nombre, gramos) values
  (1, '22 g', 22), (2, '250 g', 250), (3, '500 g', 500), (4, '1 kg', 1000), (5, 'Costal 25 kg', 25000);

insert into actividades (id, nombre, unidad, suma_inventario) values
  (1, 'Extendido', 'saco', false),
  (2, 'Limpieza y cernido', 'kg', false),
  (3, 'Envasado', 'bolsa', true),
  (4, 'Emplaye', 'tarima', false);

insert into tarifas (actividad_id, producto_id, presentacion_id, monto, vigente_desde)
select v.actividad, v.producto, v.presentacion, v.monto, hoy_mx() - 90
from (values
  (1, null::bigint, null::bigint, 12.00),
  (2, null, null, 0.80),
  (3, null, 1, 0.60), (3, null, 2, 1.50), (3, null, 3, 1.80), (3, null, 4, 2.50), (3, null, 5, 9.00),
  (3, 2, 2, 2.00),
  (4, null, null, 90.00)
) as v(actividad, producto, presentacion, monto);

insert into ingredientes (id, nombre) values
  (1, 'Maracuyá'), (2, 'Chile chipotle'), (3, 'Ajo'), (4, 'Cebolla'), (5, 'Romero');

insert into recetas (id, producto_id, nombre) values
  (1, 3, 'Maracuyá'), (2, 4, 'Chipotle'), (3, 5, 'Ajo'),
  (4, 6, 'Cebolla y ajo'), (5, 7, 'Romero'), (6, 8, 'Cebolla');

insert into receta_ingredientes (receta_id, ingrediente_id, kg_por_kg_sal, merma_esperada_pct) values
  (1, 1, 0.12, 40), (2, 2, 0.06, 12), (3, 3, 0.30, 25),
  (4, 3, 0.15, 25), (4, 4, 0.15, 20), (5, 5, 0.05, 30), (6, 4, 0.25, 20);

insert into clientes (id, nombre, tipo) values
  (1, 'Cliente industrial', 'industrial'),
  (2, 'Comercializadora del Pacífico (ejemplo)', 'comercial'),
  (3, 'Tienda gourmet La Marisma (ejemplo)', 'comercial');

insert into entradas_sal (id, fecha, origen, proveedor, tipo_sal, sacos) values
  (1, hoy_mx() - 42, 'compra', 'Salinera de la laguna (ejemplo)', 'grano', 120),
  (2, hoy_mx() - 34, 'propia', 'Salinas propias', 'flor', 40),
  (3, hoy_mx() - 25, 'compra', 'Salinera de la laguna (ejemplo)', 'grano', 160),
  (4, hoy_mx() - 7, 'propia', 'Salinas propias', 'grano', 100),
  (5, hoy_mx() - 2, 'compra', 'Salinera de la laguna (ejemplo)', 'flor', 30);

insert into lotes (id, producto_id, estado, fecha_inicio, peso_seco_kg, fecha_pesaje) values
  (1, 1, 'envasado', hoy_mx() - 40, 3620, hoy_mx() - 35),
  (2, 5, 'cerrado',  hoy_mx() - 38, 905, hoy_mx() - 31),
  (3, 2, 'envasado', hoy_mx() - 33, 1740, hoy_mx() - 27),
  (4, 1, 'envasado', hoy_mx() - 24, 4550, hoy_mx() - 17),
  (5, 4, 'envasado', hoy_mx() - 22, 915, hoy_mx() - 14),
  (6, 6, 'envasado', hoy_mx() - 22, 920, hoy_mx() - 14),
  (7, 3, 'envasado', hoy_mx() - 18, 725, hoy_mx() - 9),
  (8, 1, 'secado',   hoy_mx() - 4, null, null),
  (9, 7, 'envasado', hoy_mx() - 22, 910, hoy_mx() - 12);

insert into lote_entradas (lote_id, entrada_id, sacos) values
  (1, 1, 80), (2, 1, 20), (3, 2, 40), (4, 3, 100), (5, 3, 20), (6, 3, 20), (7, 1, 16), (8, 4, 60), (9, 3, 20);

insert into lote_ingredientes (lote_id, ingrediente_id, kg_requerido, merma_esperada_pct, kg_comprado, kg_limpio) values
  (2, 3, 271.50, 25, 365, 266),
  (5, 2, 54.90, 12, 63, 54.8),
  (6, 3, 138.00, 25, 186, 137),
  (6, 4, 138.00, 20, 175, 142),
  (7, 1, 87.00, 40, 150, 86),
  (9, 5, 45.50, 30, 66, 45);

insert into pedidos (id, cliente_id, tipo, fecha, fecha_compromiso) values
  (1, 1, 'maquila', hoy_mx() - 36, hoy_mx() - 24),
  (2, 2, 'venta',   hoy_mx() - 33, hoy_mx() - 21),
  (3, 3, 'venta',   hoy_mx() - 28, hoy_mx() - 18),
  (4, 1, 'maquila', hoy_mx() - 31, hoy_mx() - 8),
  (5, 1, 'maquila', hoy_mx() - 17, hoy_mx() + 4),
  (6, 1, 'maquila', hoy_mx() - 14, hoy_mx() + 7),
  (7, 2, 'venta',   hoy_mx() - 14, hoy_mx() + 1),
  (8, 3, 'venta',   hoy_mx() - 10, hoy_mx() + 10),
  (9, 2, 'venta',   hoy_mx() - 3, hoy_mx() + 12);

insert into pedido_lineas (id, pedido_id, producto_id, presentacion_id, bolsas, precio_bolsa) values
  (1, 1, 1, 4, 2000, 9.50),
  (2, 2, 1, 3, 1600, 12.00),
  (3, 2, 2, 3, 600, 95.00),
  (4, 3, 2, 2, 1200, 55.00),
  (5, 4, 5, 3, 2200, 16.00),
  (6, 5, 1, 4, 3000, 9.50),
  (7, 5, 1, 3, 1400, 6.00),
  (8, 6, 4, 3, 1600, 18.00),
  (9, 7, 6, 3, 1000, 48.00),
  (10, 8, 3, 2, 800, 42.00),
  (11, 8, 7, 2, 600, 38.00),
  (12, 9, 2, 2, 800, 55.00);

-- Producción: se genera a partir de un plan, repartida en días hábiles (lunes a sábado).
do $$
declare
  hoy date := hoy_mx();
  p record;
  l record;
  dias date[];
  d date;
  i integer;
  turno integer := 0;
  por_dia integer;
  del_dia integer;
  primera integer;
begin
  -- Extendido: los sacos de cada lote entre dos personas.
  for l in
    select lo.id, lo.fecha_inicio, sum(le.sacos)::integer as sacos
    from lotes lo join lote_entradas le on le.lote_id = lo.id group by lo.id, lo.fecha_inicio order by lo.id
  loop
    d := l.fecha_inicio - case when extract(dow from l.fecha_inicio) = 0 then 1 else 0 end;
    insert into registros_produccion (fecha, trabajador_id, actividad_id, lote_id, cantidad, tarifa_aplicada)
    values (d, 5, 1, l.id, l.sacos / 2, 12), (d, 6, 1, l.id, l.sacos - l.sacos / 2, 12);
  end loop;

  -- Limpieza y cernido: el peso seco repartido en dos días y dos personas.
  for l in select id, peso_seco_kg, fecha_pesaje from lotes where peso_seco_kg is not null order by id loop
    for i in 0..1 loop
      d := l.fecha_pesaje - i;
      d := d - case when extract(dow from d) = 0 then 2 else 0 end;
      insert into registros_produccion (fecha, trabajador_id, actividad_id, lote_id, cantidad, tarifa_aplicada)
      values
        (d, 1 + ((l.id + i) % 6), 2, l.id, round(l.peso_seco_kg / 4), 0.80),
        (d, 1 + ((l.id + i + 3) % 6), 2, l.id, round(l.peso_seco_kg / 4), 0.80);
    end loop;
  end loop;

  -- Envasado: (línea de pedido, lote, bolsas, desde, hasta) en días respecto a hoy.
  for p in
    select * from (values
      (1, 1, 2000, -33, -27),
      (2, 1, 1600, -31, -26),
      (3, 3,  600, -26, -23),
      (4, 3, 1200, -25, -20),
      (5, 2, 2200, -29, -12),
      (6, 4, 2400, -16, 0),
      (7, 4, 1000, -9, 0),
      (8, 5, 1100, -12, 0),
      (9, 6, 1000, -13, -5),
      (10, 7, 600, -8, 0)
    ) as plan(linea, lote, bolsas, desde, hasta)
  loop
    select array_agg(g::date order by g) into dias
    from generate_series(hoy + p.desde, hoy + p.hasta, interval '1 day') g
    where extract(dow from g) <> 0;
    por_dia := p.bolsas / array_length(dias, 1);
    for i in 1..array_length(dias, 1) loop
      del_dia := case when i = array_length(dias, 1) then p.bolsas - por_dia * (i - 1) else por_dia end;
      primera := del_dia / 2;
      insert into registros_produccion
        (fecha, trabajador_id, actividad_id, lote_id, presentacion_id, pedido_linea_id, cantidad, tarifa_aplicada)
      select dias[i], v.trabajador, 3, p.lote, pl.presentacion_id, pl.id, v.cantidad,
        (select t.monto from tarifas t
          where t.actividad_id = 3 and t.presentacion_id = pl.presentacion_id
            and (t.producto_id = pl.producto_id or t.producto_id is null)
          order by t.producto_id nulls last limit 1)
      from pedido_lineas pl,
        (values (1 + (turno % 6), primera), (1 + ((turno + 1) % 6), del_dia - primera)) as v(trabajador, cantidad)
      where pl.id = p.linea and v.cantidad > 0;
      turno := turno + 5;
    end loop;
  end loop;
end $$;

-- Tarimas (máximo 1,000 kg): (pedido, línea, lote, bolsas, emplaye, envío).
do $$
declare
  hoy date := hoy_mx();
  t record;
  nueva bigint;
  n bigint := 0;
  emp date;
begin
  for t in
    select * from (values
      (1, 1, 1, 1000, -29, -25), (1, 1, 1, 1000, -27, -25),
      (2, 2, 1, 1600, -26, -24), (2, 3, 3, 600, -23, -22),
      (3, 4, 3, 1200, -20, -19),
      (4, 5, 2, 2000, -13, -10), (4, 5, 2, 200, -12, -10),
      (5, 6, 4, 1000, -8, -6), (5, 6, 4, 1000, -2, null),
      (7, 9, 6, 1000, -5, null)
    ) as v(pedido, linea, lote, bolsas, emplaye, envio)
  loop
    n := n + 1;
    emp := hoy + t.emplaye - case when extract(dow from hoy + t.emplaye) = 0 then 1 else 0 end;
    insert into tarimas (id, pedido_id, fecha_emplaye, fecha_envio)
    values (n, t.pedido, emp, hoy + t.envio) returning id into nueva;
    insert into tarima_contenido values (nueva, t.lote, t.linea, t.bolsas);
    insert into registros_produccion (fecha, trabajador_id, actividad_id, lote_id, cantidad, tarifa_aplicada)
    values (emp, case when n % 2 = 0 then 6 else 4 end, 4, t.lote, 1, 90);
  end loop;
end $$;

-- Costos de ejemplo (inventados) ------------------------------------------

update entradas_sal set costo_por_saco = case id when 1 then 95 when 2 then 480 when 3 then 100 when 4 then 70 else 520 end;

update lote_ingredientes set precio_kg = case ingrediente_id
  when 1 then 45 when 2 then 180 when 3 then 60 when 4 then 22 else 90 end;

update productos set merma_secado_esperada_pct = case tipo when 'flor' then 12 else 9 end;

insert into insumos (id, nombre, unidad, costo_unitario) values
  (1, 'Bolsa 22 g', 'pieza', 0.35), (2, 'Bolsa 250 g', 'pieza', 1.60), (3, 'Bolsa 500 g', 'pieza', 0.90),
  (4, 'Bolsa 1 kg', 'pieza', 1.20), (5, 'Costal 25 kg', 'pieza', 9.00), (6, 'Etiqueta', 'pieza', 0.25),
  (7, 'Tarima de madera', 'pieza', 120.00), (8, 'Película para emplaye', 'rollo', 95.00),
  (9, 'Otro gasto', 'gasto', 0);

-- Empaque según lo envasado, con cerca de 1.5 % de bolsas dañadas.
insert into lote_insumos (lote_id, insumo_id, fecha, cantidad, cantidad_merma, costo_unitario)
select r.lote_id, i.id, max(r.fecha), sum(r.cantidad), ceil(sum(r.cantidad) * 0.015), i.costo_unitario
from registros_produccion r
join insumos i on i.id = r.presentacion_id
where r.actividad_id = 3
group by r.lote_id, r.presentacion_id, i.id
order by r.lote_id, i.id;

insert into lote_insumos (lote_id, insumo_id, fecha, cantidad, cantidad_merma, costo_unitario)
select r.lote_id, i.id, max(r.fecha), sum(r.cantidad), ceil(sum(r.cantidad) * 0.01), i.costo_unitario
from registros_produccion r
join insumos i on i.id = 6
where r.actividad_id = 3
group by r.lote_id, i.id
order by r.lote_id;

-- Una tarima y medio rollo de película por cada tarima armada.
insert into lote_insumos (lote_id, insumo_id, fecha, cantidad, costo_unitario)
select c.lote_id, i.id, max(t.fecha_emplaye), count(*) * case when i.id = 7 then 1 else 0.5 end, i.costo_unitario
from tarima_contenido c
join tarimas t on t.id = c.tarima_id
join insumos i on i.id in (7, 8)
group by c.lote_id, i.id
order by c.lote_id, i.id;

insert into mermas_sal (lote_id, fecha, kg, motivo) values
  (1, hoy_mx() - 28, 18, 'Barredura de mesa de envasado'),
  (2, hoy_mx() - 14, 12, 'Bolsas rotas al emplayar'),
  (4, hoy_mx() - 6, 35, 'Sal humedecida por lluvia'),
  (5, hoy_mx() - 5, 6, 'Derrame en mezclado');

-- Portal público: precios en línea (inventados) y dos solicitudes de ejemplo.
insert into catalogo_publico (producto_id, presentacion_id, precio_bolsa) values
  (1, 3, 18), (1, 4, 30),
  (2, 1, 35), (2, 2, 85), (2, 3, 150),
  (3, 2, 58), (4, 2, 58), (5, 2, 55), (6, 2, 55), (7, 2, 55), (8, 2, 52);

insert into solicitudes (id, creado_en, nombre, empresa, telefono, correo, ciudad, notas) values
  (1, now() - interval '1 day', 'Cliente de ejemplo', 'Restaurante Brisa (ejemplo)', '312 000 0001', 'compras@example.com', 'Colima', 'Entrega por la mañana, por favor.'),
  (2, now() - interval '3 hours', 'Persona de ejemplo', null, '33 0000 0002', null, 'Guadalajara', null);

insert into solicitud_lineas values
  (1, 2, 2, 24, 85), (1, 4, 2, 12, 58),
  (2, 1, 4, 6, 30), (2, 3, 2, 3, 58);

-- Deja los contadores de id después de los datos de ejemplo.
do $$
declare
  t text;
begin
  foreach t in array array['trabajadores','productos','presentaciones','actividades','tarifas','clientes','pedidos',
    'pedido_lineas','entradas_sal','lotes','ingredientes','recetas','registros_produccion','tarimas',
    'insumos','lote_insumos','mermas_sal','solicitudes'] loop
    execute format(
      'select setval(pg_get_serial_sequence(%L, ''id''), coalesce((select max(id) from %I), 1))', t, t);
  end loop;
end $$;
