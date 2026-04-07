-- ============================================================================
-- 20 OFERTAS DE EJEMPLO PARA PRUEBAS DE USABILIDAD Y DISTRIBUCIÓN
-- ============================================================================

DO $$
DECLARE
  v_user_id UUID;
  v_lab_msd UUID;
  v_lab_zoetis UUID;
  v_lab_brouwer UUID;
  v_lab_msi UUID;
  v_lab_boehringer UUID;
  
  v_prod_bravecto_10_20 UUID;
  v_prod_simparica_10_25 UUID;
  v_prod_simparica_trio UUID;
  v_prod_power_gold UUID;
  v_prod_power_ultra UUID;
  v_prod_meltra_endectocida UUID;
  v_prod_meltra_gold UUID;
  v_prod_nexgard_combo UUID;
  v_prod_nexgard_spectra UUID;
  v_prod_frontline_plus UUID;
  v_prod_vanguard_plus UUID;
BEGIN
  -- 1. Obtener usuario administrador para auditoría
  SELECT id INTO v_user_id FROM users_profile WHERE rol = 'ADMIN' LIMIT 1;
  IF v_user_id IS NULL THEN
    v_user_id := (SELECT id FROM users_profile LIMIT 1);
  END IF;

  -- 2. Asegurar laboratorios existen
  INSERT INTO laboratorios (nombre) VALUES ('MSD'), ('ZOETIS'), ('BROUWER'), ('BOEHRINGER INGELHEIM')
  ON CONFLICT DO NOTHING;
  
  SELECT id INTO v_lab_msd FROM laboratorios WHERE nombre = 'MSD' LIMIT 1;
  SELECT id INTO v_lab_zoetis FROM laboratorios WHERE nombre = 'ZOETIS' LIMIT 1;
  SELECT id INTO v_lab_brouwer FROM laboratorios WHERE nombre = 'BROUWER' LIMIT 1;
  SELECT id INTO v_lab_boehringer FROM laboratorios WHERE nombre = 'BOEHRINGER INGELHEIM' LIMIT 1;

  -- 3. Asegurar productos existen
  INSERT INTO productos (nombre, laboratorio_id, precio_base, activo) VALUES 
    ('BRAVECTO 10 A 20 KG. (500 MG)', v_lab_msd, 58413, true),
    ('SIMPARICA 40 MG 10 A 20 KG.', v_lab_zoetis, 18664, true),
    ('SIMPARICA TRIO H20 AZUL', v_lab_zoetis, 18741, true),
    ('POWER 1 MES GOLD DE 10 A 20 KG', v_lab_brouwer, 20685, true),
    ('POWER ULTRA DE 11 A 20 KG. X 3.75 ML.', v_lab_brouwer, 6496, true),
    ('MELTRA ENDECTOCIDA 1% X 50 ML.', v_lab_brouwer, 11948, true),
    ('MELTRA GOLD 20 KG X 2 COMP (1 C/10 KG)', v_lab_brouwer, 4517, true),
    ('NEXGARD COMBO GATO 2.6-7.5 KG L', v_lab_boehringer, 15741, true),
    ('NEXGARD SPECTRA NEXGARD H15 KG.(M)', v_lab_boehringer, 18716, true),
    ('FRONTLINE PLUS MED. X 1 P.', v_lab_boehringer, 6762, true),
    ('Vanguard PLUS 5 X DOSIS', v_lab_zoetis, 7773, true)
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_prod_bravecto_10_20 FROM productos WHERE nombre = 'BRAVECTO 10 A 20 KG. (500 MG)' LIMIT 1;
  SELECT id INTO v_prod_simparica_10_25 FROM productos WHERE nombre = 'SIMPARICA 40 MG 10 A 20 KG.' LIMIT 1;
  SELECT id INTO v_prod_simparica_trio FROM productos WHERE nombre = 'SIMPARICA TRIO H20 AZUL' LIMIT 1;
  SELECT id INTO v_prod_power_gold FROM productos WHERE nombre = 'POWER 1 MES GOLD DE 10 A 20 KG' LIMIT 1;
  SELECT id INTO v_prod_power_ultra FROM productos WHERE nombre = 'POWER ULTRA DE 11 A 20 KG. X 3.75 ML.' LIMIT 1;
  SELECT id INTO v_prod_meltra_endectocida FROM productos WHERE nombre = 'MELTRA ENDECTOCIDA 1% X 50 ML.' LIMIT 1;
  SELECT id INTO v_prod_meltra_gold FROM productos WHERE nombre = 'MELTRA GOLD 20 KG X 2 COMP (1 C/10 KG)' LIMIT 1;
  SELECT id INTO v_prod_nexgard_combo FROM productos WHERE nombre = 'NEXGARD COMBO GATO 2.6-7.5 KG L' LIMIT 1;
  SELECT id INTO v_prod_nexgard_spectra FROM productos WHERE nombre = 'NEXGARD SPECTRA NEXGARD H15 KG.(M)' LIMIT 1;
  SELECT id INTO v_prod_frontline_plus FROM productos WHERE nombre = 'FRONTLINE PLUS MED. X 1 P.' LIMIT 1;
  SELECT id INTO v_prod_vanguard_plus FROM productos WHERE nombre = 'Vanguard PLUS 5 X DOSIS' LIMIT 1;

  -- 4. Limpiar ofertas previas para visibilidad clara (opcional, pero ayuda a usabilidad ahora)
  -- DELETE FROM ofertas;

  -- 5. Insertar 20 Ofertas (Mes Actual y Anterior) distribuidas por estado
  
  -- BORRADOR (4)
  INSERT INTO ofertas (producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, producto_nombre, laboratorio_nombre)
  VALUES 
    (v_prod_bravecto_10_20, v_lab_msd, 20.0, 'DRAFT', v_user_id, 'BRAVECTO 10 A 20 KG', 'MSD'),
    (v_prod_simparica_10_25, v_lab_zoetis, 30.0, 'DRAFT', v_user_id, 'SIMPARICA 40 MG', 'ZOETIS'),
    (v_prod_power_gold, v_lab_brouwer, 15.0, 'DRAFT', v_user_id, 'POWER GOLD', 'BROUWER'),
    (v_prod_frontline_plus, v_lab_boehringer, 10.0, 'DRAFT', v_user_id, 'FRONTLINE PLUS', 'BOEHRINGER');

  -- ANÁLISIS (3)
  INSERT INTO ofertas (producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, producto_nombre, laboratorio_nombre)
  VALUES 
    (v_prod_meltra_endectocida, v_lab_brouwer, 25.0, 'IN_REVIEW', v_user_id, 'MELTRA ENDECTOCIDA', 'BROUWER'),
    (v_prod_simparica_trio, v_lab_zoetis, 40.0, 'IN_REVIEW', v_user_id, 'SIMPARICA TRIO', 'ZOETIS'),
    (v_prod_vanguard_plus, v_lab_zoetis, 50.0, 'IN_REVIEW', v_user_id, 'VANGUARD PLUS', 'ZOETIS');

  -- CONTENIDO (4)
  INSERT INTO ofertas (producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, producto_nombre, laboratorio_nombre)
  VALUES 
    (v_prod_bravecto_10_20, v_lab_msd, 30.0, 'IN_PROGRESS', v_user_id, 'Línea Bravecto (High Performance)', 'MSD'),
    (v_prod_power_ultra, v_lab_brouwer, 35.0, 'IN_PROGRESS', v_user_id, 'POWER ULTRA', 'BROUWER'),
    (v_prod_meltra_gold, v_lab_brouwer, 35.0, 'IN_PROGRESS', v_user_id, 'MELTRA GOLD', 'BROUWER'),
    (v_prod_nexgard_combo, v_lab_boehringer, 45.0, 'IN_PROGRESS', v_user_id, 'NEXGARD COMBO', 'BOEHRINGER');

  -- LISTO P/ DISTRIBUIR (3)
  INSERT INTO ofertas (producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, producto_nombre, laboratorio_nombre)
  VALUES 
    (v_prod_simparica_10_25, v_lab_zoetis, 40.0, 'READY_TO_DISTRIBUTE', v_user_id, 'SIMPARICA (Premium Offer)', 'ZOETIS'),
    (v_prod_nexgard_spectra, v_lab_boehringer, 35.0, 'READY_TO_DISTRIBUTE', v_user_id, 'NEXGARD SPECTRA', 'BOEHRINGER'),
    (v_prod_power_gold, v_lab_brouwer, 20.0, 'READY_TO_DISTRIBUTE', v_user_id, 'POWER GOLD (Seasonal)', 'BROUWER');

  -- DISTRIBUYENDO (3)
  INSERT INTO ofertas (producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, producto_nombre, laboratorio_nombre)
  VALUES 
    (v_prod_simparica_trio, v_lab_zoetis, 50.0, 'DISTRIBUTION_PENDING', v_user_id, 'SIMPARICA TRIO (Bulk)', 'ZOETIS'),
    (v_prod_power_ultra, v_lab_brouwer, 45.0, 'DISTRIBUTION_PENDING', v_user_id, 'POWER ULTRA (Mega Pack)', 'BROUWER'),
    (v_prod_nexgard_combo, v_lab_boehringer, 50.0, 'DISTRIBUTION_PENDING', v_user_id, 'NEXGARD COMBO (Flash Sale)', 'BOEHRINGER');

  -- MONITOREO EN VIVO (3)
  INSERT INTO ofertas (producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, producto_nombre, laboratorio_nombre)
  VALUES 
    (v_prod_nexgard_spectra, v_lab_boehringer, 40.0, 'DISTRIBUTED', v_user_id, 'NEXGARD SPECTRA (Live)', 'BOEHRINGER'),
    (v_prod_meltra_endectocida, v_lab_brouwer, 25.0, 'DISTRIBUTED', v_user_id, 'MELTRA (Active)', 'BROUWER'),
    (v_prod_bravecto_10_20, v_lab_msd, 30.0, 'DISTRIBUTED', v_user_id, 'BRAVECTO (Promo Mes)', 'MSD');

END $$;
