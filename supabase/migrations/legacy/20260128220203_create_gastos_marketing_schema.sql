/*
  # Esquema de Base de Datos - Gastos y Compras Marketing

  ## Resumen
  Este esquema implementa un sistema completo de gestión de gastos y compras para el área de Marketing,
  con control de acceso basado en roles (ADMIN, EDITOR, VIEWER) y auditoría de cambios.

  ## 1. Tablas Principales
  
  ### users_profile
  - Extensión del sistema de autenticación de Supabase
  - Almacena información adicional del usuario: nombre, email, rol
  - Roles: ADMIN (acceso completo), EDITOR (crear/editar), VIEWER (solo lectura)
  
  ### categorias
  - Clasificación de gastos (Merch, Impresiones, Eventos, etc.)
  - Campo `activa` para soft delete
  
  ### proveedores
  - Información completa de proveedores: contacto, CUIT, dirección
  - Campos de auditoría: creado_por, actualizado_por
  - Soft delete con campo `activo`
  
  ### pedidos
  - Registro central de compras/gastos
  - Tipos de comprobante: FACTURA_A, FACTURA_B, REMITO, EFECTIVO
  - Formas de pago: TRANSFERENCIA, TARJETA, EFECTIVO, MERCADOPAGO, OTRO
  - Monedas: ARS, USD
  - Estados: BORRADOR, CONFIRMADO, ANULADO
  - Campo `total_calculado` actualizado automáticamente por triggers
  - Soft delete con campo `eliminado`
  
  ### pedido_items
  - Ítems de cada pedido con cantidad y precio
  - Campo `subtotal` calculado automáticamente (cantidad × precio_unitario)
  - Cascada en delete del pedido
  
  ### adjuntos
  - Archivos vinculados a pedidos (facturas, remitos, etc.)
  - Almacena URL del archivo en Supabase Storage
  - Tipos: FACTURA, REMITO, OTRO
  
  ### audit_log
  - Registro de auditoría de todas las operaciones
  - Acciones: CREATE, UPDATE, DELETE, IMPORT
  - Almacena payload completo en formato JSONB

  ## 2. Seguridad (Row Level Security)
  
  Todas las tablas tienen RLS habilitado con las siguientes reglas:
  
  - **VIEWER**: Solo lectura en todas las tablas
  - **EDITOR**: Lectura + Crear/Editar en todas las tablas (excepto gestión de usuarios)
  - **ADMIN**: Acceso completo incluyendo soft delete y gestión de roles
  
  ## 3. Automatización (Triggers)
  
  - Cálculo automático de `subtotal` en pedido_items (cantidad × precio_unitario)
  - Recálculo automático de `total_calculado` en pedidos cuando se insertan/actualizan/eliminan items
  
  ## 4. Datos Iniciales
  
  Se crean categorías predefinidas:
  - Merch, Impresiones/Flyers, Regalos/Promos, Logística, Eventos, Suscripciones, Otros
*/

-- ============================================================================
-- FUNCIÓN HELPER: Obtener rol del usuario actual
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN (
    SELECT rol 
    FROM users_profile 
    WHERE id = auth.uid()
  );
END;
$$;

-- ============================================================================
-- TABLA: users_profile
-- ============================================================================

CREATE TABLE IF NOT EXISTS users_profile (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  email text NOT NULL,
  rol text NOT NULL CHECK (rol IN ('ADMIN', 'EDITOR', 'VIEWER')),
  creado_en timestamptz DEFAULT now()
);

ALTER TABLE users_profile ENABLE ROW LEVEL SECURITY;

-- Política: Todos los usuarios autenticados pueden ver perfiles
CREATE POLICY "usuarios_autenticados_pueden_ver_perfiles"
  ON users_profile
  FOR SELECT
  TO authenticated
  USING (true);

-- Política: Los usuarios pueden ver su propio perfil
CREATE POLICY "usuarios_pueden_ver_su_perfil"
  ON users_profile
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Política: Solo ADMIN puede insertar perfiles
CREATE POLICY "solo_admin_puede_crear_perfiles"
  ON users_profile
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() = 'ADMIN');

-- Política: Solo ADMIN puede actualizar roles
CREATE POLICY "solo_admin_puede_actualizar_perfiles"
  ON users_profile
  FOR UPDATE
  TO authenticated
  USING (get_user_role() = 'ADMIN')
  WITH CHECK (get_user_role() = 'ADMIN');

-- ============================================================================
-- TABLA: categorias
-- ============================================================================

CREATE TABLE IF NOT EXISTS categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text UNIQUE NOT NULL,
  activa boolean DEFAULT true,
  creado_en timestamptz DEFAULT now()
);

ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;

-- Política: Todos pueden leer categorías
CREATE POLICY "todos_pueden_leer_categorias"
  ON categorias
  FOR SELECT
  TO authenticated
  USING (true);

-- Política: EDITOR y ADMIN pueden crear categorías
CREATE POLICY "editor_admin_pueden_crear_categorias"
  ON categorias
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- Política: EDITOR y ADMIN pueden actualizar categorías
CREATE POLICY "editor_admin_pueden_actualizar_categorias"
  ON categorias
  FOR UPDATE
  TO authenticated
  USING (get_user_role() IN ('ADMIN', 'EDITOR'))
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- ============================================================================
-- TABLA: proveedores
-- ============================================================================

CREATE TABLE IF NOT EXISTS proveedores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  contacto_nombre text,
  telefono text,
  email text,
  cuit text,
  direccion text,
  notas text,
  activo boolean DEFAULT true,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES auth.users(id),
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES auth.users(id)
);

ALTER TABLE proveedores ENABLE ROW LEVEL SECURITY;

-- Política: Todos pueden leer proveedores
CREATE POLICY "todos_pueden_leer_proveedores"
  ON proveedores
  FOR SELECT
  TO authenticated
  USING (true);

-- Política: EDITOR y ADMIN pueden crear proveedores
CREATE POLICY "editor_admin_pueden_crear_proveedores"
  ON proveedores
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- Política: EDITOR y ADMIN pueden actualizar proveedores
CREATE POLICY "editor_admin_pueden_actualizar_proveedores"
  ON proveedores
  FOR UPDATE
  TO authenticated
  USING (get_user_role() IN ('ADMIN', 'EDITOR'))
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- ============================================================================
-- TABLA: pedidos
-- ============================================================================

CREATE TABLE IF NOT EXISTS pedidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha_compra date NOT NULL,
  proveedor_id uuid REFERENCES proveedores(id),
  categoria_id uuid REFERENCES categorias(id) NOT NULL,
  tipo_comprobante text NOT NULL CHECK (tipo_comprobante IN ('FACTURA_A', 'FACTURA_B', 'REMITO', 'EFECTIVO')),
  nro_comprobante text,
  forma_pago text CHECK (forma_pago IN ('TRANSFERENCIA', 'TARJETA', 'EFECTIVO', 'MERCADOPAGO', 'OTRO')),
  moneda text DEFAULT 'ARS' CHECK (moneda IN ('ARS', 'USD')),
  observaciones text,
  total_calculado numeric DEFAULT 0,
  estado text DEFAULT 'CONFIRMADO' CHECK (estado IN ('BORRADOR', 'CONFIRMADO', 'ANULADO')),
  eliminado boolean DEFAULT false,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES auth.users(id),
  actualizado_en timestamptz,
  actualizado_por uuid REFERENCES auth.users(id)
);

ALTER TABLE pedidos ENABLE ROW LEVEL SECURITY;

-- Política: Todos pueden leer pedidos no eliminados
CREATE POLICY "todos_pueden_leer_pedidos"
  ON pedidos
  FOR SELECT
  TO authenticated
  USING (eliminado = false OR get_user_role() = 'ADMIN');

-- Política: EDITOR y ADMIN pueden crear pedidos
CREATE POLICY "editor_admin_pueden_crear_pedidos"
  ON pedidos
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- Política: EDITOR y ADMIN pueden actualizar pedidos
CREATE POLICY "editor_admin_pueden_actualizar_pedidos"
  ON pedidos
  FOR UPDATE
  TO authenticated
  USING (get_user_role() IN ('ADMIN', 'EDITOR'))
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- ============================================================================
-- TABLA: pedido_items
-- ============================================================================

CREATE TABLE IF NOT EXISTS pedido_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto text NOT NULL,
  cantidad numeric NOT NULL,
  precio_unitario numeric,
  subtotal numeric DEFAULT 0,
  notas_item text
);

ALTER TABLE pedido_items ENABLE ROW LEVEL SECURITY;

-- Política: Todos pueden leer items
CREATE POLICY "todos_pueden_leer_items"
  ON pedido_items
  FOR SELECT
  TO authenticated
  USING (true);

-- Política: EDITOR y ADMIN pueden crear items
CREATE POLICY "editor_admin_pueden_crear_items"
  ON pedido_items
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- Política: EDITOR y ADMIN pueden actualizar items
CREATE POLICY "editor_admin_pueden_actualizar_items"
  ON pedido_items
  FOR UPDATE
  TO authenticated
  USING (get_user_role() IN ('ADMIN', 'EDITOR'))
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- Política: EDITOR y ADMIN pueden eliminar items
CREATE POLICY "editor_admin_pueden_eliminar_items"
  ON pedido_items
  FOR DELETE
  TO authenticated
  USING (get_user_role() IN ('ADMIN', 'EDITOR'));

-- ============================================================================
-- TABLA: adjuntos
-- ============================================================================

CREATE TABLE IF NOT EXISTS adjuntos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  archivo_url text,
  tipo text DEFAULT 'OTRO' CHECK (tipo IN ('FACTURA', 'REMITO', 'OTRO')),
  nombre_archivo text,
  creado_en timestamptz DEFAULT now(),
  creado_por uuid REFERENCES auth.users(id)
);

ALTER TABLE adjuntos ENABLE ROW LEVEL SECURITY;

-- Política: Todos pueden leer adjuntos
CREATE POLICY "todos_pueden_leer_adjuntos"
  ON adjuntos
  FOR SELECT
  TO authenticated
  USING (true);

-- Política: EDITOR y ADMIN pueden crear adjuntos
CREATE POLICY "editor_admin_pueden_crear_adjuntos"
  ON adjuntos
  FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() IN ('ADMIN', 'EDITOR'));

-- Política: EDITOR y ADMIN pueden eliminar adjuntos
CREATE POLICY "editor_admin_pueden_eliminar_adjuntos"
  ON adjuntos
  FOR DELETE
  TO authenticated
  USING (get_user_role() IN ('ADMIN', 'EDITOR'));

-- ============================================================================
-- TABLA: audit_log
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entidad text,
  entidad_id uuid,
  accion text CHECK (accion IN ('CREATE', 'UPDATE', 'DELETE', 'IMPORT')),
  payload jsonb,
  user_id uuid REFERENCES auth.users(id),
  creado_en timestamptz DEFAULT now()
);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Política: Solo ADMIN puede leer logs de auditoría
CREATE POLICY "solo_admin_puede_leer_audit_log"
  ON audit_log
  FOR SELECT
  TO authenticated
  USING (get_user_role() = 'ADMIN');

-- Política: Todos pueden insertar en audit_log (para registro automático)
CREATE POLICY "todos_pueden_insertar_audit_log"
  ON audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- ============================================================================
-- TRIGGERS: Cálculo automático de subtotales y totales
-- ============================================================================

-- Función: Calcular subtotal del item
CREATE OR REPLACE FUNCTION calcular_subtotal_item()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Calcular subtotal solo si precio_unitario no es null
  IF NEW.precio_unitario IS NOT NULL THEN
    NEW.subtotal := NEW.cantidad * NEW.precio_unitario;
  ELSE
    NEW.subtotal := 0;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger: Calcular subtotal antes de insertar o actualizar item
DROP TRIGGER IF EXISTS trigger_calcular_subtotal ON pedido_items;
CREATE TRIGGER trigger_calcular_subtotal
  BEFORE INSERT OR UPDATE ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION calcular_subtotal_item();

-- Función: Recalcular total del pedido
CREATE OR REPLACE FUNCTION recalcular_total_pedido()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  pedido_id_actual uuid;
BEGIN
  -- Determinar el pedido_id según la operación
  IF TG_OP = 'DELETE' THEN
    pedido_id_actual := OLD.pedido_id;
  ELSE
    pedido_id_actual := NEW.pedido_id;
  END IF;
  
  -- Actualizar el total_calculado del pedido
  UPDATE pedidos
  SET total_calculado = (
    SELECT COALESCE(SUM(subtotal), 0)
    FROM pedido_items
    WHERE pedido_id = pedido_id_actual
      AND precio_unitario IS NOT NULL
  )
  WHERE id = pedido_id_actual;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Trigger: Recalcular total después de insertar, actualizar o eliminar item
DROP TRIGGER IF EXISTS trigger_recalcular_total_insert ON pedido_items;
CREATE TRIGGER trigger_recalcular_total_insert
  AFTER INSERT ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION recalcular_total_pedido();

DROP TRIGGER IF EXISTS trigger_recalcular_total_update ON pedido_items;
CREATE TRIGGER trigger_recalcular_total_update
  AFTER UPDATE ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION recalcular_total_pedido();

DROP TRIGGER IF EXISTS trigger_recalcular_total_delete ON pedido_items;
CREATE TRIGGER trigger_recalcular_total_delete
  AFTER DELETE ON pedido_items
  FOR EACH ROW
  EXECUTE FUNCTION recalcular_total_pedido();

-- ============================================================================
-- SEED DATA: Categorías predefinidas
-- ============================================================================

INSERT INTO categorias (nombre) VALUES
  ('Merch'),
  ('Impresiones/Flyers'),
  ('Regalos/Promos'),
  ('Logística'),
  ('Eventos'),
  ('Suscripciones'),
  ('Otros')
ON CONFLICT (nombre) DO NOTHING;
