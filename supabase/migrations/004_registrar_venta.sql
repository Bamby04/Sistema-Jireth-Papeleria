-- Registra una venta completa de forma atómica y segura.
-- El cliente solo envía qué vende y cuánto; los precios y el total se calculan aquí
-- con los datos reales de la base (nunca confiar en el cliente).

create or replace function public.registrar_venta(
  p_lineas jsonb,
  p_metodo_pago text default 'efectivo'
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vendedor uuid := auth.uid();
  v_venta_id bigint;
  v_total numeric(10, 2) := 0;
  v_linea jsonb;
  v_cantidad integer;
  v_precio numeric(10, 2);
  v_subtotal numeric(10, 2);
  v_producto productos%rowtype;
  v_servicio servicios%rowtype;
begin
  -- 1. Validaciones generales
  if v_vendedor is null then
    raise exception 'Debe iniciar sesión para registrar una venta';
  end if;
  if not exists (select 1 from perfiles where id = v_vendedor) then
    raise exception 'El usuario no tiene un perfil en el sistema';
  end if;
  if p_metodo_pago not in ('efectivo', 'transferencia') then
    raise exception 'Método de pago inválido';
  end if;
  if p_lineas is null or jsonb_typeof(p_lineas) <> 'array' or jsonb_array_length(p_lineas) = 0 then
    raise exception 'La venta no tiene productos ni servicios';
  end if;
  if jsonb_array_length(p_lineas) > 50 then
    raise exception 'Una venta no puede tener más de 50 líneas';
  end if;

  -- 2. Encabezado de la venta (el total se actualiza al final)
  insert into ventas (vendedor_id, total, metodo_pago)
  values (v_vendedor, 0, p_metodo_pago)
  returning id into v_venta_id;

  -- 3. Cada línea: precio real, subtotal y descuento de existencia
  for v_linea in select * from jsonb_array_elements(p_lineas) loop
    v_cantidad := (v_linea ->> 'cantidad')::integer;
    if v_cantidad is null or v_cantidad <= 0 or v_cantidad > 1000 then
      raise exception 'Cantidad inválida';
    end if;

    if v_linea ? 'producto_id' then
      -- FOR UPDATE bloquea la fila: dos ventas simultáneas no venden lo que no hay
      select * into v_producto
      from productos
      where id = (v_linea ->> 'producto_id')::bigint and activo
      for update;

      if not found then
        raise exception 'Producto no encontrado';
      end if;
      if v_producto.existencia < v_cantidad then
        raise exception 'No hay suficiente existencia de %', v_producto.nombre;
      end if;

      v_precio := v_producto.precio;
      v_subtotal := round(v_precio * v_cantidad, 2);

      update productos
      set existencia = existencia - v_cantidad
      where id = v_producto.id;

      insert into venta_lineas (venta_id, producto_id, descripcion, cantidad, precio_unitario, subtotal)
      values (v_venta_id, v_producto.id, v_producto.nombre, v_cantidad, v_precio, v_subtotal);

    elsif v_linea ? 'servicio_id' then
      select * into v_servicio
      from servicios
      where id = (v_linea ->> 'servicio_id')::bigint and activo;

      if not found then
        raise exception 'Servicio no encontrado';
      end if;

      if v_servicio.tipo_cobro = 'monto_variable' then
        v_precio := round((v_linea ->> 'monto')::numeric, 2);
        if v_precio is null or v_precio <= 0 or v_precio > 10000 then
          raise exception 'Monto inválido para %', v_servicio.nombre;
        end if;
        v_cantidad := 1;
      else
        v_precio := v_servicio.precio;
      end if;

      v_subtotal := round(v_precio * v_cantidad, 2);

      insert into venta_lineas (venta_id, servicio_id, descripcion, cantidad, precio_unitario, subtotal)
      values (v_venta_id, v_servicio.id, v_servicio.nombre, v_cantidad, v_precio, v_subtotal);

    else
      raise exception 'Cada línea debe tener producto_id o servicio_id';
    end if;

    v_total := v_total + v_subtotal;
  end loop;

  -- 4. Total calculado en el servidor
  update ventas set total = v_total where id = v_venta_id;

  return v_venta_id;
end;
$$;

-- Solo los usuarios con sesión pueden registrar ventas
revoke all on function public.registrar_venta(jsonb, text) from public, anon;
grant execute on function public.registrar_venta(jsonb, text) to authenticated;
