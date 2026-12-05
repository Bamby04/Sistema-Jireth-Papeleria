-- Esquema inicial: Ciber & Papelería Jireht

-- 1. Perfiles: cada usuario con su rol
create table perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null,
  rol text not null default 'empleado' check (rol in ('propietaria', 'empleado')),
  creado_at timestamptz not null default now()
);

-- 2. Productos de la papelería
create table productos (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  categoria text not null default 'General',
  precio numeric(10, 2) not null check (precio >= 0),
  existencia integer not null default 0 check (existencia >= 0),
  stock_minimo integer not null default 5 check (stock_minimo >= 0),
  activo boolean not null default true,
  creado_at timestamptz not null default now()
);

-- 3. Servicios del ciber (impresiones, currículum, recargas...)
create table servicios (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  tipo_cobro text not null check (tipo_cobro in ('por_unidad', 'precio_fijo', 'monto_variable')),
  precio numeric(10, 2) not null default 0 check (precio >= 0),
  activo boolean not null default true
);

-- 4. Ventas (encabezado)
create table ventas (
  id bigint generated always as identity primary key,
  vendedor_id uuid not null references perfiles (id),
  total numeric(10, 2) not null check (total >= 0),
  metodo_pago text not null default 'efectivo' check (metodo_pago in ('efectivo', 'transferencia')),
  creado_at timestamptz not null default now()
);

-- 5. Líneas de cada venta (un producto O un servicio)
create table venta_lineas (
  id bigint generated always as identity primary key,
  venta_id bigint not null references ventas (id) on delete cascade,
  producto_id bigint references productos (id),
  servicio_id bigint references servicios (id),
  descripcion text not null,
  cantidad integer not null check (cantidad > 0),
  precio_unitario numeric(10, 2) not null check (precio_unitario >= 0),
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  check (num_nonnulls(producto_id, servicio_id) = 1)
);

-- Índices para los reportes por fecha y el detalle de ventas
create index idx_ventas_creado_at on ventas (creado_at);
create index idx_venta_lineas_venta_id on venta_lineas (venta_id);

-- ¿El usuario actual es la propietaria?
create or replace function es_propietaria()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from perfiles where id = auth.uid() and rol = 'propietaria'
  );
$$;

-- Seguridad por fila (RLS) en todas las tablas
alter table perfiles enable row level security;
alter table productos enable row level security;
alter table servicios enable row level security;
alter table ventas enable row level security;
alter table venta_lineas enable row level security;

-- Perfiles: cada quien ve el suyo; la propietaria ve todos
create policy perfiles_select_propio_o_propietaria on perfiles
  for select to authenticated
  using (id = auth.uid() or es_propietaria());

-- Productos y servicios: todos los ven; solo la propietaria los modifica
create policy productos_select_autenticados on productos
  for select to authenticated using (true);
create policy productos_gestion_propietaria on productos
  for all to authenticated
  using (es_propietaria()) with check (es_propietaria());

create policy servicios_select_autenticados on servicios
  for select to authenticated using (true);
create policy servicios_gestion_propietaria on servicios
  for all to authenticated
  using (es_propietaria()) with check (es_propietaria());

-- Ventas: cada vendedor registra las suyas; la propietaria ve todas
create policy ventas_insert_propias on ventas
  for insert to authenticated
  with check (vendedor_id = auth.uid());
create policy ventas_select_propias_o_propietaria on ventas
  for select to authenticated
  using (vendedor_id = auth.uid() or es_propietaria());

create policy venta_lineas_insert_propias on venta_lineas
  for insert to authenticated
  with check (exists (
    select 1 from ventas v where v.id = venta_id and v.vendedor_id = auth.uid()
  ));
create policy venta_lineas_select_propias_o_propietaria on venta_lineas
  for select to authenticated
  using (exists (
    select 1 from ventas v
    where v.id = venta_id and (v.vendedor_id = auth.uid() or es_propietaria())
  ));
  