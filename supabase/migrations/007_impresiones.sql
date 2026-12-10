-- 007: impresiones y copias en un solo botón + estado de la impresora

-- 1. Columnas para identificar cada combinación de impresión
alter table public.servicios add column if not exists activo boolean not null default true;
alter table public.servicios add column if not exists grupo text;
alter table public.servicios add column if not exists imp_tipo text check (imp_tipo in ('copia', 'impresion'));
alter table public.servicios add column if not exists imp_color text check (imp_color in ('bn', 'color'));
alter table public.servicios add column if not exists imp_tamano text check (imp_tamano in ('carta', 'oficio'));
alter table public.servicios add column if not exists imp_caras text check (imp_caras in ('una', 'doble'));

-- 2. Las 16 combinaciones con precios PROVISIONALES (la profe los cambia después)
insert into public.servicios (nombre, tipo_cobro, precio, grupo, imp_tipo, imp_color, imp_tamano, imp_caras)
select
  case t.v when 'copia' then 'Copia' else 'Impresión' end || ' '
    || case c.v when 'bn' then 'B/N' else 'color' end || ' '
    || z.v || ' '
    || case k.v when 'una' then 'una cara' else 'doble cara' end,
  (select s.tipo_cobro from public.servicios s where s.nombre = 'Copia B/N carta' limit 1),
  round((
    (case c.v when 'bn' then 2 else 8 end)
    + (case z.v when 'oficio' then 1 else 0 end)
    + (case t.v when 'impresion' then 1 else 0 end)
  ) * (case k.v when 'doble' then 1.5 else 1 end), 2),
  'impresion', t.v, c.v, z.v, k.v
from (values ('copia'), ('impresion')) as t(v)
cross join (values ('bn'), ('color')) as c(v)
cross join (values ('carta'), ('oficio')) as z(v)
cross join (values ('una'), ('doble')) as k(v)
where not exists (
  select 1 from public.servicios s
  where s.grupo = 'impresion'
    and s.imp_tipo = t.v and s.imp_color = c.v and s.imp_tamano = z.v and s.imp_caras = k.v
);

-- 3. Las copias sueltas de la migración 005 ya no se usan (no se borran por el historial de ventas)
update public.servicios
set activo = false
where nombre in ('Copia B/N carta', 'Copia B/N oficio', 'Copia a color', 'Copia doble cara');

-- 4. Estado de la impresora (una sola fila)
create table if not exists public.impresora (
  id smallint primary key default 1 check (id = 1),
  estado text not null default 'funciona' check (estado in ('funciona', 'solo_bn', 'no_funciona')),
  motivo text check (char_length(motivo) <= 120),
  actualizado_por uuid default auth.uid(),
  actualizado_at timestamptz not null default now()
);

insert into public.impresora (id) values (1) on conflict (id) do nothing;

alter table public.impresora enable row level security;

drop policy if exists "impresora_leer" on public.impresora;
create policy "impresora_leer" on public.impresora
  for select to authenticated
  using (true);

-- Propietaria y empleada pueden avisar que la impresora falla
drop policy if exists "impresora_cambiar" on public.impresora;
create policy "impresora_cambiar" on public.impresora
  for update to authenticated
  using (exists (select 1 from public.perfiles p where p.id = auth.uid()))
  with check (exists (select 1 from public.perfiles p where p.id = auth.uid()));

-- Guarda quién y cuándo cambió el estado (no se puede falsificar desde el cliente)
create or replace function privado.sellar_impresora()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.id := 1;
  new.actualizado_por := auth.uid();
  new.actualizado_at := now();
  return new;
end;
$$;

drop trigger if exists trg_sellar_impresora on public.impresora;
create trigger trg_sellar_impresora
  before update on public.impresora
  for each row execute function privado.sellar_impresora();

-- 5. El servidor bloquea vender impresiones si la impresora no funciona
create or replace function privado.validar_impresora()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_grupo text;
  v_color text;
  v_estado text;
  v_motivo text;
begin
  if new.servicio_id is null then
    return new;
  end if;

  select s.grupo, s.imp_color into v_grupo, v_color
  from public.servicios s
  where s.id = new.servicio_id;

  if v_grupo is distinct from 'impresion' then
    return new;
  end if;

  select i.estado, i.motivo into v_estado, v_motivo
  from public.impresora i
  where i.id = 1;

  if v_estado = 'no_funciona' then
    raise exception 'La impresora no está funcionando%', coalesce(': ' || v_motivo, '');
  end if;

  if v_estado = 'solo_bn' and v_color = 'color' then
    raise exception 'Por ahora solo hay impresiones en blanco y negro';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validar_impresora on public.venta_lineas;
create trigger trg_validar_impresora
  before insert on public.venta_lineas
  for each row execute function privado.validar_impresora();
  