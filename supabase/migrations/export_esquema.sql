-- Exporta el esquema real de la base a JSON (formato del entregable 9)
select jsonb_pretty(jsonb_build_object(
  'generado_at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'motor', 'postgres',
  'tablas', (
    select jsonb_agg(jsonb_build_object(
      'nombre', t.table_name,
      'filas', (xpath('/row/c/text()', query_to_xml(
        format('select count(*) as c from public.%I', t.table_name), false, true, ''
      )))[1]::text::int,
      'columnas', (
        select jsonb_agg(jsonb_build_object(
          'nombre', c.column_name,
          'tipo', c.data_type,
          'pk', exists (
            select 1
            from information_schema.table_constraints tc
            join information_schema.key_column_usage k
              on k.constraint_name = tc.constraint_name
             and k.table_schema = tc.table_schema
            where tc.table_schema = 'public'
              and tc.table_name = t.table_name
              and tc.constraint_type = 'PRIMARY KEY'
              and k.column_name = c.column_name
          ),
          'nulo', c.is_nullable = 'YES'
        ) order by c.ordinal_position)
        from information_schema.columns c
        where c.table_schema = 'public' and c.table_name = t.table_name
      ),
      'indices', coalesce((
        select jsonb_agg(i.indexname order by i.indexname)
        from pg_indexes i
        where i.schemaname = 'public' and i.tablename = t.table_name
      ), '[]'::jsonb),
      'relaciones', coalesce((
        select jsonb_agg(jsonb_build_object(
          'columna', a.attname,
          'referencia', fc.relname || '.' || fa.attname
        ) order by a.attname)
        from pg_constraint con
        join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
        join pg_class fc on fc.oid = con.confrelid
        join pg_namespace fn on fn.oid = fc.relnamespace
        join pg_attribute fa on fa.attrelid = con.confrelid and fa.attnum = con.confkey[1]
        where con.contype = 'f'
          and con.conrelid = format('public.%I', t.table_name)::regclass
          and fn.nspname = 'public'
      ), '[]'::jsonb),
      'politicas_rls', coalesce((
        select jsonb_agg(p.policyname order by p.policyname)
        from pg_policies p
        where p.schemaname = 'public' and p.tablename = t.table_name
      ), '[]'::jsonb)
    ) order by t.table_name)
    from information_schema.tables t
    where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
  )
)) as export;