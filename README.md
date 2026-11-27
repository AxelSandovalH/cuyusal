# Cuyusal · Mini-ERP (prototipo)

Prototipo para enseñar y validar el flujo de producción, destajo, lotes, mermas, maquila y reportes. **No es para producción.** Todos los datos son de ejemplo.

## Requisitos

- Node.js 22.22 o más nuevo
- Docker encendido
- [Supabase CLI](https://supabase.com/docs/guides/cli) (probado con 2.116)

## Instalar y correr

```bash
npm install
```

```bash
npm run db:start
```

```bash
npm run dev
```

Abre http://localhost:5173 (administración), http://localhost:5173/captura (captura en celular) y http://localhost:5173/tienda (portal público).

- `db:start` crea la base, aplica las migraciones, carga el seed la primera vez y escribe la llave local en `.env.local`.
- La base usa los puertos **55321 (API)** y **55322 (Postgres)**, para no chocar con otros proyectos de Supabase.
- Para apagarla: `npm run db:stop`.

### Cargar de nuevo los datos de ejemplo

Borra lo capturado en la base local y vuelve a cargar `supabase/seed.sql`:

```bash
npm run db:reset
```

Las fechas del seed son relativas al día en que se carga. **Cárgalo el mismo día de la demostración** para que la semana actual tenga datos (un lunes habrá poco: usa la flecha para ver la semana anterior).

### Probar desde un celular

Con el celular en la misma red Wi-Fi, usa en lugar de `npm run dev`:

```bash
npm run dev:celular
```

y abre en el celular la dirección "Network" que aparece, agregando `/captura`.

> No hay contraseña: cualquiera en esa red puede ver y cambiar los datos. Úsalo solo en una red de confianza y no publiques el prototipo en internet.

## Pruebas

```bash
npm test
```

46 pruebas de los cálculos: pago semanal por destajo, ingrediente a comprar y merma, trazabilidad, costos, mermas y ganancia por lote, el catálogo de clientes y el carrito del portal (en `src/domain/`). `npm run build` revisa además los tipos.

Las reglas de la base (sacos disponibles, peso del lote, tarima de 1,000 kg, correcciones) están en `supabase/migrations/` y no tienen pruebas automáticas.

## Demostración de 5 minutos

Antes: `npm run db:reset`.

| Min | Pantalla | Qué hacer y qué decir |
|---|---|---|
| 0–1.5 | `/captura` | Toca **María González** → **Registrar trabajo** → **Envasado** → **Sal con chipotle · 500 g** → **LOT-005** → **+100** → **Guardar**. Se ve cuánto ganó. En **Ver mi semana** aparece el registro y se puede deshacer. |
| 1.5–2.5 | **Pago semanal** | Total por persona y por día. Toca María: ahí están las 100 bolsas; se puede corregir o anular. En **Tarifas** se cambia el pago sin alterar lo ya capturado. |
| 2.5–4 | **Entradas y lotes** → **LOT-002** | Sal con ajo: merma de secado, ingrediente comprado y limpio, merma real contra esperada, y la cadena entrada → lote → tarimas → cliente. En **Recetas y mermas**, la calculadora: 10 kg de sal con ajo → comprar 4 kg. |
| 4–5 | **Maquila** → tarjeta **Cliente industrial** | Órdenes en curso e historial con su estado, conteo de bolsas, kilos e importes; abajo, de qué lote y entrada vino cada tarima. En **Pedidos** están las ventas. |

Para hablar de dinero: **Ganancia por lote** → **LOT-002** muestra costos, venta, ganancia, insumos usados y el registro de merma.

Si sobra tiempo: abre **PED-005**, arma una tarima y márcala como enviada.

## Portal público

En `/tienda` cualquier persona ve el catálogo, arma su pedido y lo envía con sus datos. **No cobra en línea.**

1. El envío crea una **solicitud** (`SOL-…`), no un pedido.
2. En **Solicitudes** (menú, con contador) se revisa y se acepta, a nombre de un cliente nuevo o existente, o se rechaza.
3. Al aceptarla aparece como pedido de venta en **Pedidos**.
4. En **Catálogo en línea** se decide qué se vende, a qué precio y qué se oculta.

Para enseñarlo: arma un pedido en `/tienda`, envíalo y acéptalo en **Solicitudes** (recarga esa pestaña si ya estaba abierta).

> **Antes de publicarlo en internet** hay que cerrar la administración: hoy vive en la misma aplicación, sin contraseña, y la base está abierta. El portal ya usa solo dos funciones (`catalogo_portal` y `enviar_solicitud`), y se comprobó a mano que con las políticas de la fase 2 el público no puede leer las tablas. Faltan además usuarios para administrar, protección contra envíos masivos y un aviso de privacidad.

## Cómo calcula

- **Pago:** cantidad × tarifa guardada en cada registro, de lunes a domingo. Lo anulado no cuenta. Gana la tarifa más específica (tamaño y producto) sobre la general.
- **Ingrediente a comprar:** kilos limpios ÷ (1 − merma). Con 25 % de merma, 3 kg limpios piden 4 kg.
- **Merma real:** (comprado − limpio) ÷ comprado.
- **Merma de secado:** contra el peso nominal (sacos × 50 kg).
- **Lote:** solo se puede envasar hasta el peso seco más los ingredientes limpios, menos la sal registrada como perdida.
- **Costo del lote:** sacos × costo por saco + ingredientes comprados × precio por kg + insumos (usados y dañados) × costo unitario + destajo. Un costo sin capturar se avisa en pantalla y no se suma.
- **Venta del lote:** bolsas en tarima (enviadas o no) más las envasadas para un pedido y aún sin tarima, al precio del pedido. Lo envasado sin pedido no se valúa.
- **Ganancia:** venta − costo. Es provisional mientras el lote esté abierto o falten costos.
- **Valor de la merma:** es informativo, porque ya está dentro del costo. En secado solo se valúa lo que pasa del porcentaje esperado. Al cerrar un lote, lo que no se envasó queda como merma sin explicar.
- **Pedido:** el envasado capturado avanza el pedido; el estado se deduce de lo envasado, emplayado y enviado.

## Estructura

```text
supabase/migrations/   esquema, reglas y acceso abierto del prototipo
supabase/fase2/        políticas RLS por rol (sin aplicar)
supabase/seed.sql      datos de ejemplo
src/domain/            cálculos puros y sus pruebas
src/data/              lectura y escritura en Supabase
src/features/          pantallas (portal/ es lo público; web/, su administración)
src/components/, app/  piezas comunes y rutas
docs/marca.md          lo investigado sobre la marca
```

## Limitaciones del prototipo

- La ganancia no incluye gastos indirectos (luz, renta, sueldos fijos), impuestos ni fletes que no se registren en el lote.
- Los insumos se registran a mano en cada lote; no hay inventario ni compras de insumos.
- La merma de secado esperada (9 % grano y sabores, 12 % flor) es inventada y todavía no se edita en pantalla.
- Corregir un costo o precio recalcula la ganancia de ese lote; no se guarda historial del cambio.
- El portal no cobra, no calcula envío, no revisa existencias ni envía avisos. Sus precios son inventados y no tiene fotos de producto.
- Sin usuarios: costos y ganancias se ven sin contraseña. Cada quien elige su nombre. La tarifa del registro la calcula la aplicación, no el servidor.
- La captura es del día; no hay pantalla para agregar registros de días anteriores.
- Armar una tarima no registra el pago del emplaye: ese trabajo lo captura quien lo hizo.
- Se cargan todos los datos al abrir; sirve para el volumen de una demostración.
- Un intento rechazado puede dejar un salto en los folios (por ejemplo, de LOT-009 a LOT-011).
- Se supone que el peso de los ingredientes limpios se suma al del lote.
- Necesita la base encendida; no funciona sin conexión a ella. La tipografía de títulos se descarga de Google Fonts (sin internet usa una del sistema).
- El Studio de Supabase está apagado porque no arrancó en el equipo de desarrollo.
- **Logotipo:** se usan los archivos publicados en cuyusal.com. El lema usa tipografías que no vienen incrustadas, así que puede verse con otra letra; pidan al cliente los archivos originales.

## Fase 2

Facturación CFDI, contabilidad, nómina formal, integración con básculas, usuarios y permisos (base en `supabase/fase2/rls_por_rol.sql`), compras y costos, certificados de análisis (COA) por lote y publicación en un servidor.

## Preguntas abiertas para el cliente

⚠️ = la respuesta puede cambiar el diseño.

### Proceso y destajo
1. ⚠️ ¿Qué tareas se pagan a destajo, en qué unidad y a cuánto? (Supuesto: extendido por saco, limpieza y cernido por kilo, envasado por bolsa, emplaye por tarima.)
2. ⚠️ ¿Hay trabajo en equipo? ¿Cómo se reparte?
3. ¿Captura cada persona en su celular o lo hace quien supervisa? ¿Alguien debe aprobar?
4. ¿Qué día cierra y se paga la semana? ¿Hay bonos, descuentos o un mínimo garantizado?
5. ¿Interesa medir rendimiento por hora o por día?
6. ¿Hay señal de internet en el invernadero y en envasado?

### Lotes y pesos
7. ⚠️ ¿Se estima el peso de la sal húmeda al recibirla? ¿Cuánto se espera perder al secar?
8. ¿Cómo identifican hoy los lotes? ¿Se mezclan entradas en un lote o lotes en una tarima?
9. ¿Cuántas bolsas lleva cada tarima? ¿Una tarima puede llevar varios pedidos?
10. ¿La Flor de Sal se seca, limpia o paga distinto? Si se cosecha de marzo a mayo, ¿cómo se almacena y registra el resto del año?
11. ¿Necesitan generar el certificado de análisis (COA) y la hoja de liberación de cada lote?

### Recetas
12. ⚠️ En "10 kg de sal con ajo llevan 3 kg de ajo": ¿son 10 kg de sal o 10 kg de producto final?
13. ¿Qué sal base lleva cada sabor? ¿Cuál es la receta y la merma real de cada ingrediente?
14. ¿El ingrediente pierde más peso al mezclarse o secarse?

### Maquila, productos y ventas
15. ⚠️ ¿El cliente de maquila entrega su propia sal, ingredientes, bolsas o etiquetas?
16. ⚠️ ¿Qué catálogo manejará el sistema? Las sales de sabor no aparecen en sus sitios, y la Sal Yodada y Fluorada (publicada) no está en este prototipo.
17. ¿Cuáles presentaciones se usan? (Publican 22 g, 250 g, 500 g, 1 kg, costales de 20 y 25 kg y supersacos.)
18. ¿Hay envíos parciales? ¿Necesitan datos de exportación (tarima tratada HT, certificados)?
19. ¿Se debe ver el dinero en el historial? ¿Quién puede verlo?
20. ¿Cuyusal y Fleur de Sel se manejan en el mismo sistema? ¿Con qué razón social?

### Marca
21. ¿Cuál logotipo es el vigente: turquesa con sol naranja (web y empaques) o el de tonos arena (Facebook e Instagram)? ¿Pueden compartir los archivos originales?
22. Los enlaces a Instagram y Facebook de cuyusal.com aparecen como no disponibles, y hay dos teléfonos distintos publicados. ¿Cuáles son los correctos?

### Costos y ganancia
23. ⚠️ ¿Qué debe entrar en el costo de un lote? ¿Se reparten luz, renta, fletes o sueldos fijos?
24. ⚠️ En maquila, ¿qué pone Cuyusal y qué el cliente? Lo que pone el cliente no debe contarse como costo.
25. ¿Cómo se calcula el costo de la sal de producción propia?
26. ¿Cuánto es normal perder al secar cada tipo de sal? ¿Y en bolsas y etiquetas?
27. ¿Quién registra los insumos y la merma, y en qué momento?
28. ¿Quién puede ver costos y ganancias?

### Portal público
29. ⚠️ ¿El portal es para menudeo, mayoreo o ambos? ¿Hay mínimo de compra o precios por volumen?
30. ⚠️ ¿Cómo quieren cobrar (transferencia, tarjeta, contra entrega) y enviar? ¿A qué zonas?
31. ¿Qué productos y precios reales se publican? ¿Pueden compartir las fotos?
32. ¿Quién atiende las solicitudes y cómo quiere que le avisen?
33. ¿Cuál es el enlace de su aviso de privacidad y dónde se publicaría el portal (por ejemplo, un subdominio de cuyusal.com)?

