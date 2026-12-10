-- Caja rápida: favoritos, variantes de copias y artículo varios.
-- ⚠ PRECIOS PROVISIONALES: reemplazar por los reales desde el panel.

alter table productos add column if not exists favorito boolean not null default false;
alter table servicios add column if not exists favorito boolean not null default false;

insert into servicios (nombre, tipo_cobro, precio) values
  ('Copia B/N carta', 'por_unidad', 2.00),
  ('Copia B/N oficio', 'por_unidad', 3.00),
  ('Copia a color', 'por_unidad', 8.00),
  ('Copia doble cara', 'por_unidad', 4.00),
  ('Artículo varios', 'monto_variable', 0.00)
on conflict (nombre) do nothing;

-- Botones de "Más vendidos" en la caja
update servicios set favorito = true
where nombre in (
  'Copia B/N carta', 'Copia a color', 'Impresión blanco y negro',
  'Impresión a color', 'Recarga de saldo', 'Artículo varios'
);
update productos set favorito = true;
