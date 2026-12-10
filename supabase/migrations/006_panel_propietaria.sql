-- Panel de la propietaria: estado de productos, servicios pausados y anulación de ventas.

alter table productos add column if not exists estado text not null default 'disponible'
  check (estado in ('disponible', 'agotado', 'proximamente'));

alter table servicios add column if not exists pausado boolean not null default false;
alter table servicios add column if not exists motivo_pausa text check (char_length(motivo_pausa) <= 120);

alter table ventas add column if not exists anulada boolean not null default false;
alter table ventas add column if not exists anulada_por uuid references perfiles (id);
alter table ventas add column if not exists anulada_at timestamptz;
alter table ventas add column if not exists motivo_anulacion text;

-- El servidor rechaza vender un servicio pausado o un producto no disponible
create or replace function privado.validar_linea_venta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nombre text;
begin
  if new.servicio_id is not null then
    select nombre into v_nombre from servicios where id = new.servicio_id and pausado;
    if found then
      raise exception 'El servicio % está pausado', v_nombre;
    end if;
  end if;
  if new.producto_id is not null then
    select nombre into v_nombre from productos where id = new.producto_id and estado <> 'disponible';
    if found then
      raise exception 'El producto % no está disponible', v_nombre;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validar_linea_venta on venta_lineas;
create trigger validar_linea_venta
  before insert on venta_lineas
  for each row execute function privado.validar_linea_venta();

-- Anular una venta: solo la propietaria, con motivo, y devuelve el stock
create or replace function public.anular_venta(p_venta_id bigint, p_motivo text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_venta ventas%rowtype;
begin
  if not privado.es_propietaria() then
    raise exception 'Solo la propietaria puede anular ventas';
  end if;
  if p_motivo is null or char_length(trim(p_motivo)) < 3 then
    raise exception 'Escriba el motivo de la anulación';
  end if;

  select * into v_venta from ventas where id = p_venta_id for update;
  if not found then
    raise exception 'Venta no encontrada';
  end if;
  if v_venta.anulada then
    raise exception 'La venta ya estaba anulada';
  end if;

  update productos p
  set existencia = p.existencia + l.total
  from (
    select producto_id, sum(cantidad) as total
    from venta_lineas
    where venta_id = p_venta_id and producto_id is not null
    group by producto_id
  ) l
  where p.id = l.producto_id;

  update ventas
  set anulada = true,
      anulada_por = auth.uid(),
      anulada_at = now(),
      motivo_anulacion = left(trim(p_motivo), 200)
  where id = p_venta_id;
end;
$$;

revoke all on function public.anular_venta(bigint, text) from public, anon;
grant execute on function public.anular_venta(bigint, text) to authenticated;
