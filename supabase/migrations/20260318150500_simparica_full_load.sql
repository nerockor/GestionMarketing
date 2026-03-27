/*
  SCRIPT UNIFICADO: CREACIÓN Y CARGA DE DATOS SIMPARICA
  Este script borra las tablas vacías de prueba anterior y crea la estructura real completa.
*/

-- 1. LIMPIEZA DE TABLAS VACÍAS DE PRUEBA (Si existen)
DROP TABLE IF EXISTS ventas_historico;
DROP TABLE IF EXISTS ofertas;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS laboratorios;

-- 2. CREACIÓN DE ESTRUCTURA REAL (COPIA EXACTA DEL MÓDULO)
CREATE TABLE laboratorios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(150) NOT NULL,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE productos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(200) NOT NULL,
  laboratorio_id UUID REFERENCES laboratorios(id) ON DELETE CASCADE,
  precio_base DECIMAL(10,2),
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE ofertas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  producto_id UUID NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  laboratorio_id UUID NOT NULL REFERENCES laboratorios(id) ON DELETE CASCADE,
  descuento_porcentaje DECIMAL(5,2),
  margen_estimado DECIMAL(5,2),
  vigencia_dias INT,
  estado VARCHAR(50) DEFAULT 'DRAFT',
  creado_por UUID,
  laboratorio_nombre VARCHAR(100),
  producto_nombre VARCHAR(200),
  fecha_activacion TIMESTAMP WITH TIME ZONE,
  fecha_termino TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE ventas_historico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha DATE NOT NULL,
  producto_id UUID REFERENCES productos(id),
  laboratorio_id UUID REFERENCES laboratorios(id),
  cantidad_vendida INT,
  precio_unitario DECIMAL(10,2),
  ingresos_totales DECIMAL(12,2),
  margen_real DECIMAL(5,2),
  oferta_id UUID REFERENCES ofertas(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. CARGA DE DATOS DE PRUEBA (SIMPARICA YoY)
DO $$
DECLARE
  v_admin_id UUID;
  v_lab_id UUID := gen_random_uuid();
  v_prod_id UUID := gen_random_uuid();
  v_oferta_2025_id UUID := gen_random_uuid();
  v_oferta_2026_id UUID := gen_random_uuid();
BEGIN
  -- Obtener un ID de usuario válido de tu tabla actual
  SELECT id INTO v_admin_id FROM users_profile LIMIT 1;

  INSERT INTO laboratorios (id, nombre) VALUES (v_lab_id, 'ZOETIS');
  INSERT INTO productos (id, nombre, laboratorio_id, precio_base) VALUES (v_prod_id, 'SIMPARICA 5 MG 1.3 A 2.5 KG', v_lab_id, 13064.90);

  -- Ofertas
  INSERT INTO ofertas (id, producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, laboratorio_nombre, producto_nombre, fecha_activacion, fecha_termino)
  VALUES (v_oferta_2025_id, v_prod_id, v_lab_id, 10.00, 'COMPLETED', v_admin_id, 'ZOETIS', 'SIMPARICA 5 MG 1.3 A 2.5 KG', '2025-03-01', '2025-03-31');

  INSERT INTO ofertas (id, producto_id, laboratorio_id, descuento_porcentaje, estado, creado_por, laboratorio_nombre, producto_nombre, fecha_activacion, fecha_termino)
  VALUES (v_oferta_2026_id, v_prod_id, v_lab_id, 15.00, 'DISTRIBUTED', v_admin_id, 'ZOETIS', 'SIMPARICA 5 MG 1.3 A 2.5 KG', '2026-03-01', '2026-03-31');

  -- Ventas Históricas
  INSERT INTO ventas_historico (fecha, producto_id, laboratorio_id, cantidad_vendida, ingresos_totales, oferta_id)
  VALUES ('2025-03-15', v_prod_id, v_lab_id, 100, 1306490, v_oferta_2025_id);

  INSERT INTO ventas_historico (fecha, producto_id, laboratorio_id, cantidad_vendida, ingresos_totales, oferta_id)
  VALUES ('2026-03-15', v_prod_id, v_lab_id, 120, 1567788, v_oferta_2026_id);

END $$;

NOTIFY pgrst, 'reload schema';
