/*
  # Sistema de Facturas y Pagos para Pedidos

  1. Modificaciones a Tabla Existente (pedidos)
    - Modificar columna `estado` para usar valores: BORRADOR, FACTURADO, PAGADO, ANULADO
    - Renombrar `forma_pago` a `metodo_pago` con valores: TRANSFERENCIA, EFECTIVO, TARJETA_CREDITO, TARJETA_REGALOS
    - Agregar columna `estado_recepcion` (NO_RECIBIDO, RECIBIDO)
    - Agregar columnas `fecha_factura`, `nro_factura`, `fecha_pago` para información complementaria

  2. Nuevas Tablas
    - `pedido_facturas`: Almacena facturas, remitos y otros comprobantes asociados a pedidos
      - Soporta múltiples archivos por pedido
      - Almacena URL del archivo en storage
      - Incluye información de la factura (número, fecha)
    
    - `pedido_pagos`: Registra pagos realizados para cada pedido
      - Método de pago, fecha, importe
      - Opcional: comprobante de pago (URL)
      - Notas adicionales

  3. Storage Bucket
    - Crear bucket `comprobantes` privado para almacenar PDFs de facturas y comprobantes de pago

  4. Triggers de Consistencia
    - Al insertar una factura: cambiar estado del pedido a FACTURADO (si está en BORRADOR)
    - Al insertar un pago: cambiar estado del pedido a PAGADO y actualizar metodo_pago y fecha_pago

  5. Seguridad RLS
    - Todas las tablas protegidas con RLS
    - Acceso basado en permisos del sistema RBAC
    - Solo ADMIN puede anular pedidos

  6. Notas Importantes
    - La integridad referencial se mantiene con ON DELETE CASCADE
    - Los triggers automatizan la actualización de estados
    - El sistema es extensible para futuros análisis automáticos de facturas
*/

-- =====================================================
-- 1. MODIFICAR TABLA PEDIDOS
-- =====================================================

-- Eliminar constraint viejo de estado si existe
DO $$
BEGIN
  ALTER TABLE pedidos DROP CONSTRAINT IF EXISTS pedidos_estado_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Actualizar valores existentes de estado a los nuevos valores
UPDATE pedidos 
SET estado = 'FACTURADO' 
WHERE estado IN ('CONFIRMADO', 'PENDIENTE', 'EN_PROCESO');

UPDATE pedidos 
SET estado = 'BORRADOR' 
WHERE estado IS NULL OR estado NOT IN ('FACTURADO', 'PAGADO', 'ANULADO', 'BORRADOR');

-- Modificar columna estado con nuevo constraint
ALTER TABLE pedidos ALTER COLUMN estado SET DEFAULT 'BORRADOR';
ALTER TABLE pedidos ADD CONSTRAINT pedidos_estado_check 
  CHECK (estado IN ('BORRADOR', 'FACTURADO', 'PAGADO', 'ANULADO'));

-- Agregar estado de recepción
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pedidos' AND column_name = 'estado_recepcion'
  ) THEN
    ALTER TABLE pedidos ADD COLUMN estado_recepcion text DEFAULT 'NO_RECIBIDO';
  END IF;
END $$;

ALTER TABLE pedidos DROP CONSTRAINT IF EXISTS pedidos_estado_recepcion_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_estado_recepcion_check 
  CHECK (estado_recepcion IN ('NO_RECIBIDO', 'RECIBIDO'));

-- Renombrar forma_pago a metodo_pago (si existe)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pedidos' AND column_name = 'forma_pago'
  ) THEN
    ALTER TABLE pedidos RENAME COLUMN forma_pago TO metodo_pago;
  END IF;
END $$;

-- Agregar constraint para metodo_pago
ALTER TABLE pedidos DROP CONSTRAINT IF EXISTS pedidos_metodo_pago_check;
ALTER TABLE pedidos ADD CONSTRAINT pedidos_metodo_pago_check 
  CHECK (metodo_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS'));

-- Agregar columnas adicionales
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pedidos' AND column_name = 'fecha_factura'
  ) THEN
    ALTER TABLE pedidos ADD COLUMN fecha_factura date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pedidos' AND column_name = 'nro_factura'
  ) THEN
    ALTER TABLE pedidos ADD COLUMN nro_factura text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pedidos' AND column_name = 'fecha_pago'
  ) THEN
    ALTER TABLE pedidos ADD COLUMN fecha_pago date;
  END IF;
END $$;

-- =====================================================
-- 2. CREAR TABLA PEDIDO_FACTURAS
-- =====================================================

CREATE TABLE IF NOT EXISTS pedido_facturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  tipo text DEFAULT 'FACTURA',
  archivo_url text NOT NULL,
  nombre_archivo text,
  fecha_factura date,
  nro_factura text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid
);

ALTER TABLE pedido_facturas DROP CONSTRAINT IF EXISTS pedido_facturas_tipo_check;
ALTER TABLE pedido_facturas ADD CONSTRAINT pedido_facturas_tipo_check 
  CHECK (tipo IN ('FACTURA', 'REMITO', 'OTRO'));

CREATE INDEX IF NOT EXISTS idx_pedido_facturas_pedido_id ON pedido_facturas(pedido_id);

ALTER TABLE pedido_facturas ENABLE ROW LEVEL SECURITY;

-- Solo usuarios con permiso pueden ver facturas
CREATE POLICY "Usuarios con permiso pueden ver facturas"
  ON pedido_facturas FOR SELECT
  TO authenticated
  USING (has_permission('pedidos_view'));

-- Solo usuarios con permiso de escritura pueden crear facturas
CREATE POLICY "Usuarios con permiso pueden crear facturas"
  ON pedido_facturas FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

-- Solo usuarios con permiso de escritura pueden actualizar facturas
CREATE POLICY "Usuarios con permiso pueden actualizar facturas"
  ON pedido_facturas FOR UPDATE
  TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

-- Solo ADMIN puede eliminar facturas
CREATE POLICY "Solo ADMIN puede eliminar facturas"
  ON pedido_facturas FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 3. CREAR TABLA PEDIDO_PAGOS
-- =====================================================

CREATE TABLE IF NOT EXISTS pedido_pagos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  metodo_pago text NOT NULL,
  fecha_pago date NOT NULL,
  importe numeric,
  moneda text DEFAULT 'ARS',
  comprobante_url text,
  notas text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid
);

ALTER TABLE pedido_pagos DROP CONSTRAINT IF EXISTS pedido_pagos_metodo_pago_check;
ALTER TABLE pedido_pagos ADD CONSTRAINT pedido_pagos_metodo_pago_check 
  CHECK (metodo_pago IN ('TRANSFERENCIA', 'EFECTIVO', 'TARJETA_CREDITO', 'TARJETA_REGALOS'));

ALTER TABLE pedido_pagos DROP CONSTRAINT IF EXISTS pedido_pagos_moneda_check;
ALTER TABLE pedido_pagos ADD CONSTRAINT pedido_pagos_moneda_check 
  CHECK (moneda IN ('ARS', 'USD'));

CREATE INDEX IF NOT EXISTS idx_pedido_pagos_pedido_id ON pedido_pagos(pedido_id);

ALTER TABLE pedido_pagos ENABLE ROW LEVEL SECURITY;

-- Solo usuarios con permiso pueden ver pagos
CREATE POLICY "Usuarios con permiso pueden ver pagos"
  ON pedido_pagos FOR SELECT
  TO authenticated
  USING (has_permission('pedidos_view'));

-- Solo usuarios con permiso de escritura pueden crear pagos
CREATE POLICY "Usuarios con permiso pueden crear pagos"
  ON pedido_pagos FOR INSERT
  TO authenticated
  WITH CHECK (has_permission('pedidos_write'));

-- Solo usuarios con permiso de escritura pueden actualizar pagos
CREATE POLICY "Usuarios con permiso pueden actualizar pagos"
  ON pedido_pagos FOR UPDATE
  TO authenticated
  USING (has_permission('pedidos_write'))
  WITH CHECK (has_permission('pedidos_write'));

-- Solo ADMIN puede eliminar pagos
CREATE POLICY "Solo ADMIN puede eliminar pagos"
  ON pedido_pagos FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );

-- =====================================================
-- 4. CREAR TRIGGER PARA ACTUALIZAR ESTADO AL INSERTAR FACTURA
-- =====================================================

CREATE OR REPLACE FUNCTION actualizar_estado_pedido_al_insertar_factura()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Si el pedido está en BORRADOR, cambiarlo a FACTURADO
  UPDATE pedidos
  SET 
    estado = CASE 
      WHEN estado = 'BORRADOR' THEN 'FACTURADO' 
      ELSE estado 
    END,
    fecha_factura = COALESCE(NEW.fecha_factura, fecha_factura),
    nro_factura = COALESCE(NEW.nro_factura, nro_factura),
    actualizado_en = now(),
    actualizado_por = NEW.creado_por
  WHERE id = NEW.pedido_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_actualizar_estado_pedido_al_insertar_factura ON pedido_facturas;

CREATE TRIGGER trigger_actualizar_estado_pedido_al_insertar_factura
AFTER INSERT ON pedido_facturas
FOR EACH ROW
EXECUTE FUNCTION actualizar_estado_pedido_al_insertar_factura();

-- =====================================================
-- 5. CREAR TRIGGER PARA ACTUALIZAR ESTADO AL INSERTAR PAGO
-- =====================================================

CREATE OR REPLACE FUNCTION actualizar_estado_pedido_al_insertar_pago()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Al insertar un pago, actualizar el pedido a PAGADO
  UPDATE pedidos
  SET 
    estado = 'PAGADO',
    metodo_pago = NEW.metodo_pago,
    fecha_pago = NEW.fecha_pago,
    actualizado_en = now(),
    actualizado_por = NEW.creado_por
  WHERE id = NEW.pedido_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_actualizar_estado_pedido_al_insertar_pago ON pedido_pagos;

CREATE TRIGGER trigger_actualizar_estado_pedido_al_insertar_pago
AFTER INSERT ON pedido_pagos
FOR EACH ROW
EXECUTE FUNCTION actualizar_estado_pedido_al_insertar_pago();

-- =====================================================
-- 6. CREAR STORAGE BUCKET PARA COMPROBANTES
-- =====================================================

-- Nota: Este bucket debe ser creado manualmente en el dashboard de Supabase
-- o mediante la API de storage. Aquí documentamos la configuración esperada:
-- 
-- Bucket: comprobantes
-- Public: false (privado)
-- Allowed MIME types: application/pdf, image/jpeg, image/png
-- Max file size: 10MB
--
-- RLS Policies:
-- - SELECT: usuarios autenticados con permiso pedidos_view
-- - INSERT: usuarios autenticados con permiso pedidos_write
-- - UPDATE: usuarios autenticados con permiso pedidos_write
-- - DELETE: solo ADMIN

INSERT INTO storage.buckets (id, name, public)
VALUES ('comprobantes', 'comprobantes', false)
ON CONFLICT (id) DO NOTHING;

-- Políticas de acceso al bucket
CREATE POLICY "Usuarios con permiso pueden ver comprobantes"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'comprobantes' 
    AND (
      EXISTS (
        SELECT 1 FROM users_profile
        WHERE users_profile.id = auth.uid()
        AND users_profile.rol = 'ADMIN'
      )
      OR has_permission('pedidos_view')
    )
  );

CREATE POLICY "Usuarios con permiso pueden subir comprobantes"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'comprobantes' 
    AND has_permission('pedidos_write')
  );

CREATE POLICY "Usuarios con permiso pueden actualizar comprobantes"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'comprobantes' 
    AND has_permission('pedidos_write')
  );

CREATE POLICY "Solo ADMIN puede eliminar comprobantes"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'comprobantes' 
    AND EXISTS (
      SELECT 1 FROM users_profile
      WHERE users_profile.id = auth.uid()
      AND users_profile.rol = 'ADMIN'
    )
  );
