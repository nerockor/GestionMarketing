/*
  CASO DE PRUEBA: SIMPARICA YoY (Year over Year)
  Este script genera los datos exactos para comparar una oferta de Marzo 2025 vs Marzo 2026.
*/

DO $$
DECLARE
  v_admin_id UUID;
  v_lab_id UUID := gen_random_uuid();
  v_prod_id UUID := gen_random_uuid();
  v_oferta_2025_id UUID := gen_random_uuid();
  v_oferta_2026_id UUID := gen_random_uuid();
BEGIN
  -- 1. Obtener Admin
  SELECT id INTO v_admin_id FROM users_profile WHERE rol = 'ADMIN' LIMIT 1;
  IF v_admin_id IS NULL THEN 
     v_admin_id := '00000000-0000-0000-0000-000000000000';
  END IF;

  -- 2. Crear Laboratorio Zoetis
  INSERT INTO laboratorios (id, nombre, activo) 
  VALUES (v_lab_id, 'ZOETIS', true)
  ON CONFLICT DO NOTHING;

  -- 3. Crear Producto Simparica
  INSERT INTO productos (id, nombre, laboratorio_id, precio_base, activo)
  VALUES (v_prod_id, 'SIMPARICA 5 MG 1.3 A 2.5 KG', v_lab_id, 13064.90, true);

  -- 4. Oferta PASADA (Marzo 2025)
  INSERT INTO ofertas (
    id, producto_id, laboratorio_id, descuento_porcentaje, margen_estimado, 
    vigencia_dias, estado, creado_por, laboratorio_nombre, producto_nombre, 
    fecha_activacion, fecha_termino, created_at
  ) VALUES (
    v_oferta_2025_id, v_prod_id, v_lab_id, 10.00, 15.00, 
    31, 'COMPLETED', v_admin_id, 'ZOETIS', 'SIMPARICA 5 MG 1.3 A 2.5 KG',
    '2025-03-01 00:00:00', '2025-03-31 23:59:59', '2025-02-20 10:00:00'
  );

  -- 5. Oferta ACTUAL (Marzo 2026)
  INSERT INTO ofertas (
    id, producto_id, laboratorio_id, descuento_porcentaje, margen_estimado, 
    vigencia_dias, estado, creado_por, laboratorio_nombre, producto_nombre, 
    fecha_activacion, fecha_termino, created_at
  ) VALUES (
    v_oferta_2026_id, v_prod_id, v_lab_id, 15.00, 14.50, 
    31, 'ACTIVE', v_admin_id, 'ZOETIS', 'SIMPARICA 5 MG 1.3 A 2.5 KG',
    '2026-03-01 00:00:00', '2026-03-31 23:59:59', '2026-03-18 09:00:00'
  );

  -- 6. Ventas Históricas para la comparativa (Simuladas)
  -- Ventas Marzo 2025 (Cuando estaba la oferta de 10%)
  INSERT INTO ventas_historico (fecha, producto_id, laboratorio_id, cantidad_vendida, precio_unitario, ingresos_totales, margen_real, oferta_id)
  VALUES ('2025-03-15', v_prod_id, v_lab_id, 100, 13064.90, 1306490, 15.50, v_oferta_2025_id);

  -- Ventas Marzo 2026 (Hasta hoy)
  INSERT INTO ventas_historico (fecha, producto_id, laboratorio_id, cantidad_vendida, precio_unitario, ingresos_totales, margen_real, oferta_id)
  VALUES ('2026-03-15', v_prod_id, v_lab_id, 120, 13064.90, 1567788, 14.80, v_oferta_2026_id);

END $$;
