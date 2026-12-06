-- Datos iniciales reales: Ciber & Papelería Jireht
-- Productos de la papelería
INSERT  INTO productos (
    nombre,
    categoria,
    precio,
    existencia,
    stock_minimo
)
VALUES                 ('Cuaderno espiral blanco', 'Cuadernos', 20.00, 20, 5),
                       ('Lapicero tinta negra BIC', 'Escritura', 10.00, 30, 10),
                       ('Borrador', 'Escritura', 7.00, 10, 3);

-- Servicios del ciber
INSERT  INTO servicios (
    nombre,
    tipo_cobro,
    precio
)
VALUES                 ('Impresión blanco y negro', 'por_unidad', 5.00),
                       ('Impresión a color', 'por_unidad', 10.00),
                       ('Fotocopia', 'por_unidad', 5.00),
                       ('Currículum', 'precio_fijo', 15.00),
                       ('Recarga de saldo', 'monto_variable', 0.00);